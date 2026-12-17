import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Under Review', 'Completed'],
      default: 'Pending',
      index: true,
    },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
    visibility: { type: String, enum: ['personal', 'team', 'client'], default: 'team' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null, index: true },
    workDate: { type: Date, default: Date.now, index: true },
    year: { type: Number, index: true },
    month: { type: Number, min: 1, max: 12, index: true },
    deadline: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    rootFolder: { type: mongoose.Schema.Types.ObjectId, ref: 'Folder', default: null },
    tags: [{ type: String }],
  },
  { timestamps: true, collection: 'projects' }
);

projectSchema.pre('save', function syncMonthYear(next) {
  const d = this.workDate ? new Date(this.workDate) : new Date();
  this.year = d.getFullYear();
  this.month = d.getMonth() + 1;
  if (this.status === 'Completed' && !this.completedAt) {
    this.completedAt = new Date();
    this.progress = 100;
  }
  next();
});

export default mongoose.model('Project', projectSchema);
