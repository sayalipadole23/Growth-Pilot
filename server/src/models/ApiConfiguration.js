import mongoose from 'mongoose';

const apiConfigurationSchema = new mongoose.Schema(
  {
    provider: {
      type: String,
      enum: ['gemini', 'openai', 'anthropic', 'custom'],
      required: true,
      default: 'gemini',
      index: true,
    },
    label: { type: String, required: true, trim: true },
    modelName: { type: String, default: 'gemini-2.0-flash' },
    customEndpoint: { type: String, default: '' },
    encryptedKey: { type: String, required: true, select: false },
    iv: { type: String, required: true, select: false },
    authTag: { type: String, required: true, select: false },
    maskedKey: { type: String, required: true },
    priority: { type: Number, required: true, default: 1, index: true },
    isActive: { type: Boolean, default: true, index: true },
    status: {
      type: String,
      enum: ['Active', 'Backup', 'RateLimited', 'Exhausted', 'Invalid', 'Inactive'],
      default: 'Backup',
      index: true,
    },
    connectionStatus: {
      type: String,
      enum: ['Untested', 'Healthy', 'Failed', 'RateLimited'],
      default: 'Untested',
    },
    cooldownUntil: { type: Date, default: null },
    lastUsedAt: { type: Date, default: null },
    lastError: { type: String, default: '' },
    quotaStatus: { type: String, default: 'Unknown' },
    totalRequests: { type: Number, default: 0 },
    failedRequests: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true, collection: 'apiConfigurations' }
);

apiConfigurationSchema.index({ isActive: 1, priority: 1 });

export default mongoose.model('ApiConfiguration', apiConfigurationSchema);
