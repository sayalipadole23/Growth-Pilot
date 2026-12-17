import mongoose from 'mongoose';

const monthlyRecordSchema = new mongoose.Schema(
  {
    recordType: {
      type: String,
      enum: ['NOTE', 'REPORT', 'MILESTONE', 'CLIENT_ACTIVITY', 'TASK_SUMMARY'],
      default: 'NOTE',
      index: true,
    },
    title: { type: String, required: true, trim: true },
    summary: { type: String, default: '' },
    workDate: { type: Date, required: true, index: true },
    year: { type: Number, required: true, index: true },
    month: { type: Number, min: 1, max: 12, required: true, index: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true, collection: 'monthlyRecords' }
);

monthlyRecordSchema.pre('validate', function syncDates(next) {
  const d = this.workDate ? new Date(this.workDate) : new Date();
  this.year = d.getFullYear();
  this.month = d.getMonth() + 1;
  next();
});

monthlyRecordSchema.index({ year: 1, month: 1, createdAt: -1 });

export default mongoose.model('MonthlyRecord', monthlyRecordSchema);
