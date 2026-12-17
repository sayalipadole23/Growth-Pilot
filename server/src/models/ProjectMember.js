import mongoose from 'mongoose';

const projectMemberSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    accessRole: {
      type: String,
      enum: ['OWNER', 'EDITOR', 'VIEWER'],
      default: 'EDITOR',
    },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, collection: 'projectMembers' }
);

projectMemberSchema.index({ project: 1, user: 1 }, { unique: true });

export default mongoose.model('ProjectMember', projectMemberSchema);
