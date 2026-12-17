import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    userCode: {
      type: String,
      unique: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ['ADMIN', 'USER'], default: 'USER', index: true },
    roleRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Role' },
    department: { type: String, default: 'Engineering' },
    jobTitle: { type: String, default: 'Workspace Member' },
    phone: { type: String, default: '' },
    avatar: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    themePreference: { type: String, enum: ['light', 'dark'], default: 'light' },
    notificationPreferences: {
      projectAssignments: { type: Boolean, default: true },
      fileUploads: { type: Boolean, default: true },
      clientUpdates: { type: Boolean, default: true },
      deadlines: { type: Boolean, default: true },
      securityAlerts: { type: Boolean, default: true },
    },
    lastLogin: { type: Date },
    lastLoginIp: { type: String, default: '' },
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
    resetPasswordTokenHash: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
  },
  { timestamps: true, collection: 'users' }
);

userSchema.pre('save', async function onSave(next) {
  if (!this.userCode) {
    const suffix = String(Math.floor(100 + Math.random() * 900));
    this.userCode = `USR-${suffix}${Date.now().toString().slice(-2)}`;
  }
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

export default mongoose.model('User', userSchema);
