import mongoose from 'mongoose';

const adminUploadSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, default: 0 },
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    storageProvider: { type: String, enum: ['cloudinary', 'local'], default: 'local' },
    description: { type: String, default: '' },
    tags: [{ type: String, trim: true }],
    year: { type: Number, required: true },
    month: { type: String, required: true },
    folder: { type: mongoose.Schema.Types.ObjectId, ref: 'Folder', default: null },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    sharedWith: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true, collection: 'AdminUploads' }
);

adminUploadSchema.index({ year: 1, month: 1 });
adminUploadSchema.index({ originalName: 'text', description: 'text', tags: 'text' });

export default mongoose.model('AdminUpload', adminUploadSchema);
