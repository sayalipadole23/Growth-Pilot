import express from 'express';
import { body } from 'express-validator';
import ApiConfiguration from '../models/ApiConfiguration.js';
import ApiUsageLog from '../models/ApiUsageLog.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { encryptSecret, maskApiKey } from '../utils/crypto.js';
import { recordAudit } from '../utils/auditLogger.js';
import { testApiConfiguration, clearKeyCooldown } from '../services/llmKeyManager.js';

const router = express.Router();
router.use(requireAuth, requireAdmin);

function toSafeKeyDto(doc) {
  return {
    _id: doc._id,
    provider: doc.provider,
    label: doc.label,
    modelName: doc.modelName,
    customEndpoint: doc.customEndpoint,
    maskedKey: doc.maskedKey,
    priority: doc.priority,
    isActive: doc.isActive,
    status: doc.status,
    connectionStatus: doc.connectionStatus,
    cooldownUntil: doc.cooldownUntil,
    lastUsedAt: doc.lastUsedAt,
    lastError: doc.lastError,
    quotaStatus: doc.quotaStatus,
    totalRequests: doc.totalRequests,
    failedRequests: doc.failedRequests,
    createdAt: doc.createdAt,
  };
}

router.get('/', async (_req, res, next) => {
  try {
    const keys = await ApiConfiguration.find().sort({ priority: 1, createdAt: 1 });
    res.json({ keys: keys.map(toSafeKeyDto) });
  } catch (err) {
    next(err);
  }
});

router.get('/usage-logs', async (_req, res, next) => {
  try {
    const logs = await ApiUsageLog.find().sort({ createdAt: -1 }).limit(100);
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  [
    body('provider').isIn(['gemini', 'openai', 'anthropic', 'custom']).withMessage('Invalid provider'),
    body('label').trim().notEmpty().withMessage('Key label is required'),
    body('apiKey').trim().isLength({ min: 8 }).withMessage('Valid API key is required'),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const { provider, label, apiKey, modelName, customEndpoint = '', priority = 1, isActive = true } = req.body;
      const encrypted = encryptSecret(apiKey);
      const maskedKey = maskApiKey(apiKey);

      const defaultModels = {
        gemini: 'gemini-2.0-flash',
        openai: 'gpt-4o-mini',
        anthropic: 'claude-3-5-haiku-latest',
        custom: 'gpt-4o-mini',
      };

      const config = await ApiConfiguration.create({
        provider,
        label: label.trim(),
        modelName: modelName?.trim() || defaultModels[provider],
        customEndpoint: customEndpoint.trim(),
        encryptedKey: encrypted.encryptedKey,
        iv: encrypted.iv,
        authTag: encrypted.authTag,
        maskedKey,
        priority: Number(priority) || 1,
        isActive: Boolean(isActive),
        status: isActive ? (Number(priority) === 1 ? 'Active' : 'Backup') : 'Inactive',
        createdBy: req.user._id,
      });

      await recordAudit({
        req,
        user: req.user,
        category: 'ADMIN_ACTIVITY',
        activityType: 'API_KEY_ADDED',
        description: `Added ${provider} API key "${config.label}" (${config.maskedKey}) at priority #${config.priority}`,
        status: 'SUCCESS',
      });

      res.status(201).json({ key: toSafeKeyDto(config) });
    } catch (err) {
      next(err);
    }
  }
);

router.patch('/:id', async (req, res, next) => {
  try {
    const config = await ApiConfiguration.findById(req.params.id);
    if (!config) return res.status(404).json({ message: 'API key configuration not found.' });

    const { label, priority, isActive, modelName, customEndpoint } = req.body;
    if (label !== undefined) config.label = String(label).trim();
    if (priority !== undefined) config.priority = Number(priority);
    if (modelName !== undefined) config.modelName = String(modelName).trim();
    if (customEndpoint !== undefined) config.customEndpoint = String(customEndpoint).trim();
    if (isActive !== undefined) {
      config.isActive = Boolean(isActive);
      if (!config.isActive) {
        config.status = 'Inactive';
      } else {
        config.status = config.priority === 1 ? 'Active' : 'Backup';
      }
    }

    await config.save();

    await recordAudit({
      req,
      user: req.user,
      category: 'ADMIN_ACTIVITY',
      activityType: 'API_CONFIGURATION_CHANGED',
      description: `Updated API key "${config.label}" (${config.maskedKey}) — Active: ${config.isActive}, Priority: #${config.priority}`,
      status: 'SUCCESS',
    });

    res.json({ key: toSafeKeyDto(config) });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/test', async (req, res, next) => {
  try {
    const config = await ApiConfiguration.findById(req.params.id).select('+encryptedKey +iv +authTag');
    if (!config) return res.status(404).json({ message: 'API key not found.' });

    const result = await testApiConfiguration(config);

    await recordAudit({
      req,
      user: req.user,
      category: 'ADMIN_ACTIVITY',
      activityType: 'API_KEY_TESTED',
      description: `Tested API key "${config.label}" (${config.maskedKey}): ${result.ok ? 'Healthy' : result.error}`,
      status: result.ok ? 'SUCCESS' : 'FAILURE',
    });

    res.json({ result, key: toSafeKeyDto(config) });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/reset-cooldown', async (req, res, next) => {
  try {
    const config = await ApiConfiguration.findById(req.params.id);
    if (!config) return res.status(404).json({ message: 'API key not found.' });
    clearKeyCooldown(config._id);
    config.cooldownUntil = null;
    config.lastError = '';
    config.status = config.isActive ? (config.priority === 1 ? 'Active' : 'Backup') : 'Inactive';
    await config.save();
    res.json({ key: toSafeKeyDto(config) });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const config = await ApiConfiguration.findByIdAndDelete(req.params.id);
    if (!config) return res.status(404).json({ message: 'API key not found.' });
    clearKeyCooldown(config._id);

    await recordAudit({
      req,
      user: req.user,
      category: 'ADMIN_ACTIVITY',
      activityType: 'API_KEY_REMOVED',
      description: `Removed API key "${config.label}" (${config.maskedKey})`,
      status: 'SUCCESS',
    });

    res.json({ message: 'API key removed.' });
  } catch (err) {
    next(err);
  }
});

export default router;
