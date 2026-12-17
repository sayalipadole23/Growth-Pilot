import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true, trim: true },
    storedName: { type: String, required: true },
    mimeType: { type: String, required: true },
    extension: { type: String, default: '' },
    size: { type: Number, required: true },
    storageProvider: { type: String, enum: ['local', 'cloudinary'], default: 'local' },
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    section: {
      type: String,
      enum: ['My Projects', 'Admin Resources', 'Client Workspace', 'Monthly Workspace'],
      default: 'My Projects',
      index: true,
    },
    category: { type: String, default: 'General', index: true },
    folder: { type: mongoose.Schema.Types.ObjectId, ref: 'Folder', default: null, index: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null, index: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    assignedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    isPublicToUsers: { type: Boolean, default: false },
    workDate: { type: Date, default: Date.now },
    year: { type: Number, index: true },
    month: { type: Number, min: 1, max: 12, index: true },
    tags: [{ type: String }],
  },
  { timestamps: true, collection: 'files' }
);

fileSchema.pre('save', function syncDate(next) {
  const d = this.workDate ? new Date(this.workDate) : new Date();
  this.year = d.getFullYear();
  this.month = d.getMonth() + 1;
  next();
});

export default mongoose.model('File', fileSchema);
