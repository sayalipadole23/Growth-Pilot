import express from 'express';
import fs from 'fs';
import AIConversation from '../models/AIConversation.js';
import AIGeneratedIdea from '../models/AIGeneratedIdea.js';
import Project from '../models/Project.js';
import { authenticate } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { generateTopicContent, analyzeVideoContent } from '../services/aiService.js';
import { logActivity } from '../utils/activityLogger.js';

const router = express.Router();
router.use(authenticate);

router.get('/conversations', async (req, res, next) => {
  try {
    const conversations = await AIConversation.find({ user: req.user._id })
      .select('title updatedAt createdAt')
      .sort({ updatedAt: -1 });
    res.json({ conversations });
  } catch (err) {
    next(err);
  }
});

router.get('/conversations/:id', async (req, res, next) => {
  try {
    const conversation = await AIConversation.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!conversation) return res.status(404).json({ message: 'Conversation not found' });
    res.json({ conversation });
  } catch (err) {
    next(err);
  }
});

router.delete('/conversations/:id', async (req, res, next) => {
  try {
    const deleted = await AIConversation.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!deleted) return res.status(404).json({ message: 'Conversation not found' });
    res.json({ message: 'Conversation deleted' });
  } catch (err) {
    next(err);
  }
});

router.post('/generate', async (req, res, next) => {
  try {
    const { conversationId, prompt, platform } = req.body;
    if (!prompt?.trim()) {
      return res.status(400).json({ message: 'Prompt or topic is required' });
    }

    let conversation = conversationId
      ? await AIConversation.findOne({ _id: conversationId, user: req.user._id })
      : null;

    if (!conversation) {
      conversation = await AIConversation.create({
        user: req.user._id,
        title: prompt.trim().slice(0, 60),
        messages: [],
      });
    }

    const aiResult = await generateTopicContent({
      prompt: prompt.trim(),
      platform,
      history: conversation.messages,
    });

    conversation.messages.push(
      { role: 'user', content: prompt.trim(), mode: 'topic' },
      {
        role: 'assistant',
        content: aiResult.content,
        mode: 'topic',
        structured: aiResult.structured,
      }
    );
    await conversation.save();

    await logActivity({
      userId: req.user._id,
      action: `generated creative AI ideas for "${prompt.trim().slice(0, 40)}"`,
      entityType: 'ai',
      entityId: conversation._id,
    });

    res.json({ conversation });
  } catch (err) {
    next(err);
  }
});

router.post('/analyze-video', upload.single('video'), async (req, res, next) => {
  const uploadedPath = req.file?.path;
  try {
    const { conversationId, videoUrl, prompt } = req.body;
    if (!uploadedPath && !videoUrl?.trim()) {
      return res.status(400).json({ message: 'Upload a video file or provide a video URL' });
    }

    const aiResult = await analyzeVideoContent({
      filePath: uploadedPath,
      videoUrl: videoUrl?.trim(),
      prompt: prompt?.trim(),
    });

    let conversation = conversationId
      ? await AIConversation.findOne({ _id: conversationId, user: req.user._id })
      : null;

    const sourceLabel = req.file
      ? `Uploaded Video: ${req.file.originalname}`
      : `Video URL: ${videoUrl.trim()}`;

    if (!conversation) {
      conversation = await AIConversation.create({
        user: req.user._id,
        title: sourceLabel.slice(0, 60),
        messages: [],
      });
    }

    const userMessage = [sourceLabel, prompt?.trim()].filter(Boolean).join('\n');
    conversation.messages.push(
      { role: 'user', content: userMessage, mode: 'video', videoSource: sourceLabel },
      {
        role: 'assistant',
        content: aiResult.content,
        mode: 'video',
        videoSource: sourceLabel,
        structured: aiResult.structured,
      }
    );
    await conversation.save();

    await logActivity({
      userId: req.user._id,
      action: `analyzed video with Creative AI (${aiResult.extractedFrameCount} frames)`,
      entityType: 'ai',
      entityId: conversation._id,
    });

    res.json({ conversation });
  } catch (err) {
    next(err);
  } finally {
    if (uploadedPath && fs.existsSync(uploadedPath)) {
      try {
        fs.unlinkSync(uploadedPath);
      } catch {
        // ignore cleanup
      }
    }
  }
});

router.post('/conversations/:id/regenerate', async (req, res, next) => {
  try {
    const conversation = await AIConversation.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!conversation || conversation.messages.length < 2) {
      return res.status(400).json({ message: 'Nothing to regenerate' });
    }

    const lastUserMsg = [...conversation.messages].reverse().find((m) => m.role === 'user');
    if (!lastUserMsg) {
      return res.status(400).json({ message: 'No user prompt found to regenerate' });
    }

    const aiResult = await generateTopicContent({
      prompt: lastUserMsg.content,
      platform: req.body.platform,
      history: conversation.messages.slice(0, -1),
    });

    if (conversation.messages[conversation.messages.length - 1].role === 'assistant') {
      conversation.messages.pop();
    }
    conversation.messages.push({
      role: 'assistant',
      content: aiResult.content,
      mode: lastUserMsg.mode || 'topic',
      structured: aiResult.structured,
    });
    await conversation.save();

    res.json({ conversation });
  } catch (err) {
    next(err);
  }
});

router.get('/ideas', async (req, res, next) => {
  try {
    const ideas = await AIGeneratedIdea.find({ user: req.user._id })
      .populate('project', 'name month year')
      .populate('client', 'companyName')
      .sort({ createdAt: -1 });
    res.json({ ideas });
  } catch (err) {
    next(err);
  }
});

router.post('/ideas', async (req, res, next) => {
  try {
    const { title, content, structured, projectId, clientId, conversationId } = req.body;
    if (!title?.trim() || !content?.trim()) {
      return res.status(400).json({ message: 'Title and content are required' });
    }

    const keywords = [
      ...(structured?.primaryKeywords || []),
      ...(structured?.secondaryKeywords || []),
      ...(structured?.trendingKeywords || []),
      ...(structured?.hashtags || []),
    ].slice(0, 30);

    const idea = await AIGeneratedIdea.create({
      title: title.trim(),
      content,
      structured: structured || null,
      keywords,
      user: req.user._id,
      project: projectId || null,
      client: clientId || null,
      conversation: conversationId || null,
    });

    if (projectId) {
      await Project.findByIdAndUpdate(projectId, {
        $push: {
          notes: {
            $each: [{ content: `[AI Idea: ${title.trim()}]\n${content}`, author: req.user._id }],
            $position: 0,
          },
        },
      });
    }

    res.status(201).json({ idea });
  } catch (err) {
    next(err);
  }
});

router.delete('/ideas/:id', async (req, res, next) => {
  try {
    await AIGeneratedIdea.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    res.json({ message: 'Idea deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
