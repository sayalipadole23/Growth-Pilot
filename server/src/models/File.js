import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, default: 0 },
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    storageProvider: { type: String, enum: ['cloudinary', 'local'], default: 'local' },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null },
    folder: { type: mongoose.Schema.Types.ObjectId, ref: 'Folder', default: null },
    clientSubfolder: { type: String, default: '' },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    year: { type: Number },
    month: { type: String },
  },
  { timestamps: true, collection: 'Files' }
);

fileSchema.index({ originalName: 'text' });

export default mongoose.model('File', fileSchema);
