import mongoose from 'mongoose';

const aiGeneratedIdeaSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true },
    structured: { type: mongoose.Schema.Types.Mixed, default: null },
    keywords: [{ type: String }],
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null },
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'AIConversation', default: null },
  },
  { timestamps: true, collection: 'AIGeneratedIdeas' }
);

aiGeneratedIdeaSchema.index({ title: 'text', content: 'text', keywords: 'text' });

export default mongoose.model('AIGeneratedIdea', aiGeneratedIdeaSchema);
