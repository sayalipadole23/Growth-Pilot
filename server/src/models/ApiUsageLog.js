import mongoose from 'mongoose';

const apiUsageLogSchema = new mongoose.Schema(
  {
    apiConfig: { type: mongoose.Schema.Types.ObjectId, ref: 'ApiConfiguration', default: null, index: true },
    provider: { type: String, required: true },
    keyLabel: { type: String, default: '' },
    maskedKey: { type: String, default: '' },
    eventType: {
      type: String,
      enum: ['REQUEST_SUCCESS', 'KEY_TEST', 'RATE_LIMIT', 'QUOTA_EXHAUSTED', 'FAILOVER_SWITCH', 'ALL_KEYS_EXHAUSTED', 'NETWORK_ERROR'],
      required: true,
      index: true,
    },
    statusCode: { type: Number, default: 200 },
    latencyMs: { type: Number, default: 0 },
    retryAfterSeconds: { type: Number, default: 0 },
    message: { type: String, default: '' },
    triggeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, collection: 'apiUsageLogs' }
);

apiUsageLogSchema.index({ createdAt: -1 });

export default mongoose.model('ApiUsageLog', apiUsageLogSchema);
