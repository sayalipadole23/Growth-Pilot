import mongoose from 'mongoose';

const folderSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    scope: {
      type: String,
      enum: ['projects', 'admin_uploads', 'clients'],
      required: true,
    },
    year: { type: Number },
    month: { type: String },
    path: { type: String, trim: true },
    parentFolder: { type: mongoose.Schema.Types.ObjectId, ref: 'Folder', default: null },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, collection: 'Folders' }
);

folderSchema.index({ scope: 1, year: 1, month: 1 });
folderSchema.index({ name: 'text', path: 'text' });

export default mongoose.model('Folder', folderSchema);
