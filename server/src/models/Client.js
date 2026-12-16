import mongoose from 'mongoose';

const communicationSchema = new mongoose.Schema(
  {
    type: { type: String, default: 'Meeting Note' },
    content: { type: String, required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const feedbackSchema = new mongoose.Schema(
  {
    comment: { type: String, required: true },
    revisionRequired: { type: Boolean, default: false },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const clientSchema = new mongoose.Schema(
  {
    companyName: { type: String, required: true, trim: true },
    contactPerson: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, default: '' },
    website: { type: String, default: '' },
    businessCategory: { type: String, default: '' },
    projectType: { type: String, default: '' },
    budget: { type: String, default: '' },
    deadline: { type: Date, default: null },
    referenceLinks: [{ type: String }],
    additionalNotes: { type: String, default: '' },
    status: {
      type: String,
      enum: ['New', 'Onboarding', 'Active', 'Completed'],
      default: 'New',
    },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rootFolder: { type: mongoose.Schema.Types.ObjectId, ref: 'Folder' },
    communicationHistory: [communicationSchema],
    feedbackHistory: [feedbackSchema],
    onboardedYear: { type: Number },
    onboardedMonth: { type: String },
  },
  { timestamps: true, collection: 'Clients' }
);

clientSchema.index({ companyName: 'text', contactPerson: 'text', businessCategory: 'text' });

export default mongoose.model('Client', clientSchema);
