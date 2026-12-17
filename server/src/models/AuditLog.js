import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    logCode: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    userCode: { type: String, default: 'SYSTEM', index: true },
    userName: { type: String, default: 'System / Anonymous' },
    userRole: { type: String, default: 'GUEST' },
    category: {
      type: String,
      enum: ['AUTH', 'USER_ACTIVITY', 'ADMIN_ACTIVITY', 'SECURITY', 'API'],
      required: true,
      index: true,
    },
    activityType: { type: String, required: true, index: true },
    description: { type: String, required: true },
    ipAddress: { type: String, default: '127.0.0.1', index: true },
    deviceInfo: { type: String, default: 'Unknown' },
    status: { type: String, enum: ['SUCCESS', 'FAILURE', 'ALERT'], default: 'SUCCESS', index: true },
    isSuspicious: { type: Boolean, default: false, index: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'auditLogs',
  }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ userCode: 1, createdAt: -1 });
auditLogSchema.index({ activityType: 1, createdAt: -1 });

// Enforce immutability through normal application interfaces
const blockMutation = function blockAuditMutation(next) {
  next(new Error('Audit logs are immutable and cannot be modified or deleted.'));
};

auditLogSchema.pre('updateOne', blockMutation);
auditLogSchema.pre('updateMany', blockMutation);
auditLogSchema.pre('findOneAndUpdate', blockMutation);
auditLogSchema.pre('deleteOne', blockMutation);
auditLogSchema.pre('findOneAndDelete', blockMutation);

export default mongoose.model('AuditLog', auditLogSchema);
