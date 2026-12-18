import mongoose from 'mongoose';

const clientRequirementSchema = new mongoose.Schema(
  {
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Under Review', 'Approved', 'Completed'],
      default: 'Pending',
      index: true,
    },
    dueDate: { type: Date, default: null },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    attachments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'File' }],
    submittedByName: { type: String, default: '' },
    adminFulfillmentNote: { type: String, default: '' },
    fulfilledAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true, collection: 'clientRequirements' }
);

export default mongoose.model('ClientRequirement', clientRequirementSchema);
