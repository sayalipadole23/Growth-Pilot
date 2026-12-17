import express from 'express';
import { body } from 'express-validator';
import AIConversation from '../models/AIConversation.js';
import AIMessage from '../models/AIMessage.js';
import { requireAuth } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { generateSupportResponse } from '../services/aiSupportService.js';
import { notifyAdmins } from '../services/notificationService.js';
import { recordAudit } from '../utils/auditLogger.js';

const router = express.Router();
router.use(requireAuth);

router.get('/conversations', async (req, res, next) => {
  try {
    const conversations = await AIConversation.find({ user: req.user._id })
      .sort({ lastMessageAt: -1 })
      .limit(30);
    res.json({ conversations });
  } catch (err) {
    next(err);
  }
});

router.get('/conversations/:id/messages', async (req, res, next) => {
  try {
    const convo = await AIConversation.findOne({ _id: req.params.id, user: req.user._id });
    if (!convo) return res.status(404).json({ message: 'Conversation not found.' });

    const messages = await AIMessage.find({ conversation: convo._id }).sort({ createdAt: 1 });
    res.json({ conversation: convo, messages });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/chat',
  [body('question').trim().isLength({ min: 2, max: 2000 }).withMessage('Please enter a support question')],
  validateRequest,
  async (req, res, next) => {
    try {
      const { question, conversationId = null, moduleContext = 'general' } = req.body;

      let convo = null;
      if (conversationId) {
        convo = await AIConversation.findOne({ _id: conversationId, user: req.user._id });
      }
      if (!convo) {
        convo = await AIConversation.create({
          user: req.user._id,
          title: question.slice(0, 60),
          moduleContext,
        });
      }

      const userMsg = await AIMessage.create({
        conversation: convo._id,
        user: req.user._id,
        sender: 'user',
        content: question,
        moduleContext,
      });

      const aiResult = await generateSupportResponse({
        question,
        moduleContext,
        user: req.user,
        req,
      });

      const assistantMsg = await AIMessage.create({
        conversation: convo._id,
        user: req.user._id,
        sender: 'assistant',
        content: aiResult.content,
        moduleContext,
        providerUsed: aiResult.providerUsed,
      });

      convo.lastMessageAt = new Date();
      convo.moduleContext = moduleContext;
      await convo.save();

      res.json({
        conversation: convo,
        userMessage: userMsg,
        assistantMessage: assistantMsg,
        failoverOccurred: Boolean(aiResult.failoverOccurred),
        allKeysExhausted: Boolean(aiResult.allKeysExhausted),
      });
    } catch (err) {
      next(err);
    }
  }
);

router.patch('/messages/:id/feedback', async (req, res, next) => {
  try {
    const { feedback } = req.body;
    if (!['helpful', 'not_helpful'].includes(feedback)) {
      return res.status(400).json({ message: 'Invalid feedback value.' });
    }
    const msg = await AIMessage.findOne({ _id: req.params.id, user: req.user._id });
    if (!msg) return res.status(404).json({ message: 'Message not found.' });
    msg.feedback = feedback;
    await msg.save();
    res.json({ message: msg });
  } catch (err) {
    next(err);
  }
});

router.post('/messages/:id/report', async (req, res, next) => {
  try {
    const msg = await AIMessage.findOne({ _id: req.params.id, user: req.user._id });
    if (!msg) return res.status(404).json({ message: 'Message not found.' });
    msg.reportedUnresolved = true;
    await msg.save();

    await AIConversation.findByIdAndUpdate(msg.conversation, { escalatedToAdmin: true });

    await notifyAdmins({
      senderId: req.user._id,
      type: 'AI_ISSUE_REPORT',
      title: `Unresolved Support Issue Reported by ${req.user.name}`,
      message: `Module: ${msg.moduleContext}. Note: ${req.body.note || 'User requested human admin assistance.'}`,
      link: '/admin/security-audit',
    });

    await recordAudit({
      req,
      user: req.user,
      category: 'USER_ACTIVITY',
      activityType: 'SUPPORT_ISSUE_ESCALATED',
      description: `User escalated unresolved AI support conversation (${msg.moduleContext})`,
      status: 'SUCCESS',
    });

    res.json({ message: 'Issue escalated to Admin support team.' });
  } catch (err) {
    next(err);
  }
});

router.delete('/conversations/:id', async (req, res, next) => {
  try {
    const convo = await AIConversation.findOne({ _id: req.params.id, user: req.user._id });
    if (!convo) return res.status(404).json({ message: 'Conversation not found.' });
    await AIMessage.deleteMany({ conversation: convo._id });
    await convo.deleteOne();
    res.json({ message: 'Conversation cleared.' });
  } catch (err) {
    next(err);
  }
});

export default router;
