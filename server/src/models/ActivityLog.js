import mongoose from 'mongoose';

const activityLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true },
    entityType: {
      type: String,
      enum: ['user', 'project', 'client', 'requirement', 'file', 'admin_upload', 'ai', 'notification'],
      required: true,
    },
    entityId: { type: mongoose.Schema.Types.ObjectId, default: null },
    details: { type: String, default: '' },
    year: { type: Number },
    month: { type: String },
  },
  { timestamps: true, collection: 'ActivityLogs' }
);

activityLogSchema.index({ user: 1, createdAt: -1 });
activityLogSchema.index({ year: 1, month: 1 });

export default mongoose.model('ActivityLog', activityLogSchema);
