import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    mode: { type: String, enum: ['topic', 'video'], default: 'topic' },
    videoSource: { type: String, default: '' },
    structured: { type: mongoose.Schema.Types.Mixed, default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const aiConversationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, default: 'New Creative Chat' },
    messages: [messageSchema],
  },
  { timestamps: true, collection: 'AIConversations' }
);

export default mongoose.model('AIConversation', aiConversationSchema);
