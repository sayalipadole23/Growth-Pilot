import express from 'express';
import SystemSetting from '../models/SystemSetting.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { recordAudit } from '../utils/auditLogger.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    let settings = await SystemSetting.findOne({ key: 'global' });
    if (!settings) {
      settings = await SystemSetting.create({ key: 'global' });
    }
    if (req.user.role !== 'ADMIN') {
      return res.json({
        settings: {
          general: settings.general,
          preferences: settings.preferences,
        },
      });
    }
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

router.put('/admin', requireAdmin, async (req, res, next) => {
  try {
    let settings = await SystemSetting.findOne({ key: 'global' });
    if (!settings) settings = new SystemSetting({ key: 'global' });

    const sections = ['general', 'security', 'storage', 'notifications', 'audit', 'preferences'];
    for (const s of sections) {
      if (req.body[s] && typeof req.body[s] === 'object') {
        settings[s] = { ...settings[s].toObject?.(), ...req.body[s] };
      }
    }
    await settings.save();

    await recordAudit({
      req,
      user: req.user,
      category: 'ADMIN_ACTIVITY',
      activityType: 'SECURITY_SETTINGS_CHANGED',
      description: 'Admin updated global workspace & security settings',
      status: 'SUCCESS',
    });

    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

export default router;
