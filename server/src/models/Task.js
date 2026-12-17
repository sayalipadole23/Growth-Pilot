import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null, index: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Completed'],
      default: 'Pending',
      index: true,
    },
    priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
    workDate: { type: Date, default: Date.now, index: true },
    dueDate: { type: Date, default: null },
    year: { type: Number, index: true },
    month: { type: Number, min: 1, max: 12, index: true },
  },
  { timestamps: true, collection: 'tasks' }
);

taskSchema.pre('save', function syncMonth(next) {
  const d = this.workDate ? new Date(this.workDate) : new Date();
  this.year = d.getFullYear();
  this.month = d.getMonth() + 1;
  next();
});

export default mongoose.model('Task', taskSchema);
