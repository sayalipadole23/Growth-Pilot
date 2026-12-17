import AuditLog from '../models/AuditLog.js';
import { extractClientIp, parseDeviceInfo } from './requestMeta.js';

const SENSITIVE_KEYS = new Set([
  'password',
  'newpassword',
  'currentpassword',
  'token',
  'jwt',
  'apikey',
  'rawkey',
  'secret',
  'authorization',
  'encryptedkey',
]);

function scrubMetadata(input) {
  if (!input || typeof input !== 'object') return {};
  const out = {};
  for (const [k, v] of Object.entries(input)) {
    if (SENSITIVE_KEYS.has(k.toLowerCase())) {
      out[k] = '[REDACTED]';
    } else if (v && typeof v === 'object' && !Array.isArray(v)) {
      out[k] = scrubMetadata(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

let logCounterSeed = 0;

async function generateLogCode() {
  logCounterSeed += 1;
  const count = await AuditLog.countDocuments();
  const seq = String(count + logCounterSeed).padStart(3, '0');
  const suffix = cryptoRandomSuffix();
  return `LOG-${seq}-${suffix}`;
}

function cryptoRandomSuffix() {
  return Math.random().toString(36).substring(2, 6).toUpperCase();
}

export async function recordAudit({
  req = null,
  user = null,
  userCode = null,
  userName = null,
  userRole = null,
  category = 'USER_ACTIVITY',
  activityType,
  description,
  status = 'SUCCESS',
  isSuspicious = false,
  metadata = {},
}) {
  try {
    const logCode = await generateLogCode();
    return await AuditLog.create({
      logCode,
      user: user?._id || null,
      userCode: userCode || user?.userCode || 'SYSTEM',
      userName: userName || user?.name || 'System / Anonymous',
      userRole: userRole || user?.role || 'GUEST',
      category,
      activityType,
      description,
      ipAddress: extractClientIp(req),
      deviceInfo: parseDeviceInfo(req),
      status,
      isSuspicious,
      metadata: scrubMetadata(metadata),
    });
  } catch (err) {
    console.error('Audit log error:', err.message);
    return null;
  }
}
