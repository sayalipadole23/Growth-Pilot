import mongoose from 'mongoose';

const meetingNoteSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    summary: { type: String, required: true },
    meetingDate: { type: Date, default: Date.now },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { _id: true, timestamps: true }
);

const historyEntrySchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    actorName: { type: String, default: 'System' },
    at: { type: Date, default: Date.now },
  },
  { _id: true }
);

const clientSchema = new mongoose.Schema(
  {
    clientCode: { type: String, unique: true, index: true },
    clientName: { type: String, required: true, trim: true },
    companyName: { type: String, required: true, trim: true, index: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phoneNumber: { type: String, default: '' },
    website: { type: String, default: '' },
    projectName: { type: String, required: true, trim: true },
    projectDescription: { type: String, default: '' },
    projectCategory: { type: String, default: 'Web Application' },
    budget: { type: Number, default: 0 },
    expectedDeadline: { type: Date, default: null },
    requiredTechnologies: [{ type: String }],
    status: {
      type: String,
      enum: ['New', 'Onboarding', 'Requirements Received', 'In Progress', 'Under Review', 'Completed'],
      default: 'New',
      index: true,
    },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    assignedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true }],
    linkedProject: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
    rootFolder: { type: mongoose.Schema.Types.ObjectId, ref: 'Folder', default: null },
    meetingNotes: [meetingNoteSchema],
    history: [historyEntrySchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    workDate: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: 'clients' }
);

clientSchema.pre('save', function onSave(next) {
  if (!this.clientCode) {
    this.clientCode = `CLT-${Math.floor(1000 + Math.random() * 9000)}`;
  }
  next();
});

export default mongoose.model('Client', clientSchema);
