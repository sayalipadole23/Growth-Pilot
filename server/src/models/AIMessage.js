import mongoose from 'mongoose';

const aiMessageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AIConversation',
      required: true,
      index: true,
    },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sender: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    moduleContext: { type: String, default: 'general' },
    providerUsed: { type: String, default: 'built-in-kb' },
    feedback: { type: String, enum: ['helpful', 'not_helpful', null], default: null },
    reportedUnresolved: { type: Boolean, default: false },
  },
  { timestamps: true, collection: 'aiMessages' }
);

export default mongoose.model('AIMessage', aiMessageSchema);
