import mongoose from 'mongoose';

const aiConversationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, default: 'New Support Inquiry' },
    moduleContext: { type: String, default: 'general' },
    isResolved: { type: Boolean, default: false },
    escalatedToAdmin: { type: Boolean, default: false },
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: 'aiConversations' }
);

export default mongoose.model('AIConversation', aiConversationSchema);
