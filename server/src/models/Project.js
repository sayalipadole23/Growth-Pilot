import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema(
  {
    content: { type: String, required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    category: { type: String, default: 'General' },
    creationDate: { type: Date, default: Date.now },
    year: { type: Number, required: true },
    month: { type: String, required: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null },
    folder: { type: mongoose.Schema.Types.ObjectId, ref: 'Folder' },
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Completed'],
      default: 'Pending',
    },
    notes: [noteSchema],
    completedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'Projects' }
);

projectSchema.index({ year: 1, month: 1, status: 1 });
projectSchema.index({ name: 'text', description: 'text', category: 'text' });

export default mongoose.model('Project', projectSchema);
