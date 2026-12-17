import crypto from 'node:crypto';

function getEncryptionKey() {
  const secret =
    process.env.API_KEY_ENCRYPTION_SECRET ||
    process.env.JWT_SECRET ||
    'growthpilot-dev-encryption-secret-change-in-production';
  return crypto.createHash('sha256').update(String(secret)).digest();
}

export function encryptSecret(plainText) {
  if (!plainText || typeof plainText !== 'string') {
    throw new Error('Cannot encrypt empty API key');
  }
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  let encrypted = cipher.update(plainText.trim(), 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');

  return {
    encryptedKey: encrypted,
    iv: iv.toString('hex'),
    authTag,
  };
}

export function decryptSecret({ encryptedKey, iv, authTag }) {
  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    key,
    Buffer.from(iv, 'hex')
  );
  decipher.setAuthTag(Buffer.from(authTag, 'hex'));
  let decrypted = decipher.update(encryptedKey, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

export function maskApiKey(rawKey = '') {
  const clean = String(rawKey).trim();
  if (clean.length <= 8) return '****';
  const prefix = clean.slice(0, 4);
  const suffix = clean.slice(-4);
  return `${prefix}****${suffix}`;
}
