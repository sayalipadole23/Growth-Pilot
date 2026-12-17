import ApiConfiguration from '../models/ApiConfiguration.js';
import ApiUsageLog from '../models/ApiUsageLog.js';
import { decryptSecret } from '../utils/crypto.js';
import { notifyAdmins } from './notificationService.js';
import { recordAudit } from '../utils/auditLogger.js';

// In-memory lock to prevent concurrent requests from repeatedly picking a cooling-down key
const temporaryBlockMap = new Map();

function isQuotaOrRateLimit(statusCode, errorBody = '') {
  const msg = String(errorBody).toLowerCase();
  if (statusCode === 429) return true;
  if (
    statusCode === 403 &&
    (msg.includes('quota') || msg.includes('rate') || msg.includes('resource_exhausted') || msg.includes('exceeded'))
  ) {
    return true;
  }
  return msg.includes('resource_exhausted') || msg.includes('quota') || msg.includes('rate limit');
}

function isInvalidAuth(statusCode, errorBody = '') {
  const msg = String(errorBody).toLowerCase();
  return (
    statusCode === 401 ||
    msg.includes('api_key_invalid') ||
    msg.includes('invalid api key') ||
    msg.includes('incorrect api key')
  );
}

async function callProviderWithKey(config, rawKey, promptPayload) {
  const start = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);

  try {
    if (config.provider === 'gemini') {
      const model = config.modelName || 'gemini-2.0-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(rawKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: promptPayload.systemPrompt }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: promptPayload.userPrompt }],
            },
          ],
          generationConfig: {
            temperature: 0.25,
            maxOutputTokens: 700,
          },
        }),
      });

      const bodyText = await res.text();
      let json = {};
      try {
        json = JSON.parse(bodyText);
      } catch {
        json = { raw: bodyText };
      }

      if (!res.ok) {
        const retryAfter = Number(res.headers.get('retry-after') || 0);
        const err = new Error(json?.error?.message || bodyText || `HTTP ${res.status}`);
        err.statusCode = res.status;
        err.retryAfterSeconds = Number.isFinite(retryAfter) ? retryAfter : 0;
        err.bodyText = bodyText;
        throw err;
      }

      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      return { text, latencyMs: Date.now() - start };
    }

    if (config.provider === 'openai' || config.provider === 'custom') {
      const endpoint =
        config.provider === 'custom' && config.customEndpoint
          ? config.customEndpoint
          : 'https://api.openai.com/v1/chat/completions';
      const model = config.modelName || 'gpt-4o-mini';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${rawKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          temperature: 0.25,
          messages: [
            { role: 'system', content: promptPayload.systemPrompt },
            { role: 'user', content: promptPayload.userPrompt },
          ],
        }),
      });
      const bodyText = await res.text();
      let json = {};
      try {
        json = JSON.parse(bodyText);
      } catch {
        json = {};
      }
      if (!res.ok) {
        const retryAfter = Number(res.headers.get('retry-after') || 0);
        const err = new Error(json?.error?.message || bodyText || `HTTP ${res.status}`);
        err.statusCode = res.status;
        err.retryAfterSeconds = Number.isFinite(retryAfter) ? retryAfter : 0;
        err.bodyText = bodyText;
        throw err;
      }
      const text = json?.choices?.[0]?.message?.content || '';
      return { text, latencyMs: Date.now() - start };
    }

    if (config.provider === 'anthropic') {
      const model = config.modelName || 'claude-3-5-haiku-latest';
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': rawKey,
          'anthropic-version': '2023-06-01',
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          max_tokens: 700,
          system: promptPayload.systemPrompt,
          messages: [{ role: 'user', content: promptPayload.userPrompt }],
        }),
      });
      const bodyText = await res.text();
      let json = {};
      try {
        json = JSON.parse(bodyText);
      } catch {
        json = {};
      }
      if (!res.ok) {
        const retryAfter = Number(res.headers.get('retry-after') || 0);
        const err = new Error(json?.error?.message || bodyText || `HTTP ${res.status}`);
        err.statusCode = res.status;
        err.retryAfterSeconds = Number.isFinite(retryAfter) ? retryAfter : 0;
        err.bodyText = bodyText;
        throw err;
      }
      const text = json?.content?.[0]?.text || '';
      return { text, latencyMs: Date.now() - start };
    }

    throw new Error(`Unsupported provider: ${config.provider}`);
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Execute an LLM request with automatic priority-based API key failover.
 * Accepts optional `executorOverride` for deterministic automated testing.
 */
export async function executeWithKeyFailover({
  promptPayload,
  triggeredByUser = null,
  req = null,
  executorOverride = null,
}) {
  const now = new Date();
  const candidates = await ApiConfiguration.find({
    isActive: true,
    status: { $ne: 'Invalid' },
    $or: [{ cooldownUntil: null }, { cooldownUntil: { $lte: now } }],
  })
    .select('+encryptedKey +iv +authTag')
    .sort({ priority: 1, createdAt: 1 });

  const eligible = candidates.filter((c) => {
    const blockedUntil = temporaryBlockMap.get(String(c._id));
    return !blockedUntil || blockedUntil <= Date.now();
  });

  if (!eligible.length) {
    return { ok: false, reason: 'NO_ACTIVE_KEYS', text: '' };
  }

  let switchedFrom = null;

  for (let i = 0; i < eligible.length; i++) {
    const cfg = eligible[i];
    const rawKey = decryptSecret({
      encryptedKey: cfg.encryptedKey,
      iv: cfg.iv,
      authTag: cfg.authTag,
    });

    try {
      const result = executorOverride
        ? await executorOverride(cfg, rawKey, promptPayload)
        : await callProviderWithKey(cfg, rawKey, promptPayload);

      cfg.status = 'Active';
      cfg.connectionStatus = 'Healthy';
      cfg.lastUsedAt = new Date();
      cfg.lastError = '';
      cfg.cooldownUntil = null;
      cfg.totalRequests += 1;
      await cfg.save();

      await ApiUsageLog.create({
        apiConfig: cfg._id,
        provider: cfg.provider,
        keyLabel: cfg.label,
        maskedKey: cfg.maskedKey,
        eventType: switchedFrom ? 'FAILOVER_SWITCH' : 'REQUEST_SUCCESS',
        statusCode: 200,
        latencyMs: result.latencyMs || 0,
        message: switchedFrom
          ? `Automatic failover succeeded: switched from ${switchedFrom} to ${cfg.label} (${cfg.maskedKey})`
          : `Request completed with ${cfg.label}`,
        triggeredBy: triggeredByUser?._id || null,
      });

      if (switchedFrom) {
        await notifyAdmins({
          senderId: triggeredByUser?._id || null,
          type: 'API_FAILOVER',
          title: 'Automatic API Key Failover Executed',
          message: `Switched from ${switchedFrom} to ${cfg.label} (${cfg.maskedKey}) after quota/rate-limit response.`,
          link: '/admin/api-keys',
        });
      }

      return {
        ok: true,
        text: result.text,
        providerUsed: `${cfg.provider}:${cfg.label}`,
        maskedKey: cfg.maskedKey,
        failoverOccurred: Boolean(switchedFrom),
      };
    } catch (err) {
      const statusCode = err.statusCode || 500;
      const bodyText = err.bodyText || err.message || '';
      const quotaError = isQuotaOrRateLimit(statusCode, bodyText);
      const authError = isInvalidAuth(statusCode, bodyText);

      cfg.failedRequests += 1;
      cfg.lastError = String(err.message || 'Provider request failed').slice(0, 260);

      if (quotaError) {
        const retrySecs = Math.max(err.retryAfterSeconds || 0, 900);
        const cooldownUntil = new Date(Date.now() + retrySecs * 1000);
        temporaryBlockMap.set(String(cfg._id), cooldownUntil.getTime());

        cfg.status = statusCode === 429 && err.retryAfterSeconds > 0 ? 'RateLimited' : 'Exhausted';
        cfg.connectionStatus = 'RateLimited';
        cfg.cooldownUntil = cooldownUntil;
        cfg.quotaStatus = 'Quota Exhausted / Rate Limited';
        await cfg.save();

        await ApiUsageLog.create({
          apiConfig: cfg._id,
          provider: cfg.provider,
          keyLabel: cfg.label,
          maskedKey: cfg.maskedKey,
          eventType: statusCode === 429 ? 'RATE_LIMIT' : 'QUOTA_EXHAUSTED',
          statusCode,
          retryAfterSeconds: retrySecs,
          message: `Key ${cfg.label} (${cfg.maskedKey}) hit quota/rate-limit. Cooldown ${retrySecs}s.`,
          triggeredBy: triggeredByUser?._id || null,
        });

        await recordAudit({
          req,
          user: triggeredByUser,
          category: 'API',
          activityType: 'API_KEY_QUOTA_FAILOVER',
          description: `API key ${cfg.label} (${cfg.maskedKey}) reached quota/rate limit; attempting backup key`,
          status: 'ALERT',
        });

        switchedFrom = `${cfg.label} (${cfg.maskedKey})`;
        continue;
      }

      if (authError) {
        cfg.status = 'Invalid';
        cfg.connectionStatus = 'Failed';
        await cfg.save();
        switchedFrom = `${cfg.label} (${cfg.maskedKey})`;
        continue;
      }

      // Transient network error: record and allow next key or exit cleanly without infinite loops
      cfg.connectionStatus = 'Failed';
      await cfg.save();
      await ApiUsageLog.create({
        apiConfig: cfg._id,
        provider: cfg.provider,
        keyLabel: cfg.label,
        maskedKey: cfg.maskedKey,
        eventType: 'NETWORK_ERROR',
        statusCode,
        message: `Transient error on ${cfg.label}: ${cfg.lastError}`,
        triggeredBy: triggeredByUser?._id || null,
      });
      switchedFrom = `${cfg.label} (${cfg.maskedKey})`;
    }
  }

  await ApiUsageLog.create({
    provider: 'system',
    eventType: 'ALL_KEYS_EXHAUSTED',
    statusCode: 503,
    message: 'All configured API keys are temporarily exhausted or unavailable.',
    triggeredBy: triggeredByUser?._id || null,
  });

  await notifyAdmins({
    senderId: triggeredByUser?._id || null,
    type: 'API_FAILOVER',
    title: 'All Configured API Keys Exhausted',
    message: 'All authorized API keys in the API Key Manager reached quota or failed. Add a new key to restore live LLM responses.',
    link: '/admin/api-keys',
  });

  return {
    ok: false,
    reason: 'ALL_KEYS_EXHAUSTED',
    text: '',
  };
}

export async function testApiConfiguration(config) {
  const rawKey = decryptSecret({
    encryptedKey: config.encryptedKey,
    iv: config.iv,
    authTag: config.authTag,
  });
  const start = Date.now();
  try {
    const res = await callProviderWithKey(config, rawKey, {
      systemPrompt: 'Reply with OK only.',
      userPrompt: 'Connection check',
    });
    config.connectionStatus = 'Healthy';
    config.status = config.isActive ? (config.priority === 1 ? 'Active' : 'Backup') : 'Inactive';
    config.lastError = '';
    config.cooldownUntil = null;
    temporaryBlockMap.delete(String(config._id));
    await config.save();

    await ApiUsageLog.create({
      apiConfig: config._id,
      provider: config.provider,
      keyLabel: config.label,
      maskedKey: config.maskedKey,
      eventType: 'KEY_TEST',
      statusCode: 200,
      latencyMs: res.latencyMs,
      message: `Connection test succeeded (${res.latencyMs}ms)`,
    });
    return { ok: true, latencyMs: res.latencyMs };
  } catch (err) {
    config.connectionStatus = err.statusCode === 429 ? 'RateLimited' : 'Failed';
    config.lastError = String(err.message || 'Connection test failed').slice(0, 260);
    await config.save();

    await ApiUsageLog.create({
      apiConfig: config._id,
      provider: config.provider,
      keyLabel: config.label,
      maskedKey: config.maskedKey,
      eventType: 'KEY_TEST',
      statusCode: err.statusCode || 500,
      latencyMs: Date.now() - start,
      message: `Connection test failed: ${config.lastError}`,
    });
    return { ok: false, error: config.lastError, statusCode: err.statusCode || 500 };
  }
}

export function clearKeyCooldown(configId) {
  temporaryBlockMap.delete(String(configId));
}
