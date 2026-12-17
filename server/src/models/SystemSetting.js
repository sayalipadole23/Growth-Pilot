import mongoose from 'mongoose';

const systemSettingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'global' },
    general: {
      workspaceName: { type: String, default: 'GROWTHPILOT' },
      tagline: { type: String, default: 'Organize Smarter. Work Better. Grow Faster.' },
      supportEmail: { type: String, default: 'support@growthpilot.io' },
      defaultTimezone: { type: String, default: 'UTC' },
    },
    security: {
      maxFailedLogins: { type: Number, default: 5 },
      lockoutMinutes: { type: Number, default: 15 },
      sessionTimeoutHours: { type: Number, default: 24 },
      rememberMeDays: { type: Number, default: 14 },
      suspiciousLoginThreshold: { type: Number, default: 3 },
      enforceStrongPasswords: { type: Boolean, default: true },
    },
    storage: {
      provider: { type: String, enum: ['local', 'cloudinary'], default: 'local' },
      maxFileSizeMb: { type: Number, default: 25 },
      allowedExtensions: {
        type: [String],
        default: ['pdf', 'docx', 'doc', 'xlsx', 'xls', 'csv', 'txt', 'md', 'png', 'jpg', 'jpeg', 'webp', 'mp4', 'mov', 'zip', 'json'],
      },
    },
    notifications: {
      enableSecurityAlerts: { type: Boolean, default: true },
      enableFailoverAlerts: { type: Boolean, default: true },
      enableDeadlineReminders: { type: Boolean, default: true },
    },
    audit: {
      retentionDays: { type: Number, default: 365 },
      captureUserAgent: { type: Boolean, default: true },
      alertOnUnknownIp: { type: Boolean, default: true },
    },
    preferences: {
      defaultTheme: { type: String, enum: ['light', 'dark'], default: 'light' },
      enableAiFloatingWidget: { type: Boolean, default: true },
    },
  },
  { timestamps: true, collection: 'systemSettings' }
);

export default mongoose.model('SystemSetting', systemSettingSchema);
