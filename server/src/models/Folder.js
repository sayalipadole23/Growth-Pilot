import mongoose from 'mongoose';

const folderSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 140 },
    section: {
      type: String,
      enum: ['My Projects', 'Admin Resources', 'Client Workspace', 'Monthly Workspace'],
      required: true,
      index: true,
    },
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Folder', default: null, index: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null, index: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    assignedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    isPublicToUsers: { type: Boolean, default: false },
    isSystem: { type: Boolean, default: false },
    year: { type: Number, default: null },
    month: { type: Number, min: 1, max: 12, default: null },
  },
  { timestamps: true, collection: 'folders' }
);

folderSchema.index({ section: 1, parent: 1, name: 1 });

export default mongoose.model('Folder', folderSchema);
