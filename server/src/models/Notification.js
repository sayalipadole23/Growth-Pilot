import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    type: {
      type: String,
      enum: [
        'PROJECT_ASSIGNED',
        'FILE_UPLOADED',
        'CLIENT_REQUIREMENT',
        'DEADLINE',
        'STATUS_CHANGED',
        'ANNOUNCEMENT',
        'SECURITY_ALERT',
        'API_FAILOVER',
        'AI_ISSUE_REPORT',
      ],
      default: 'ANNOUNCEMENT',
      index: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    link: { type: String, default: '' },
    isRead: { type: Boolean, default: false, index: true },
    readAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'notifications' }
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

export default mongoose.model('Notification', notificationSchema);
