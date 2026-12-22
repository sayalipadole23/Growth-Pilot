import os from 'node:os';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';

import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import repositoryRoutes from './routes/repositoryRoutes.js';
import clientRoutes from './routes/clientRoutes.js';
import monthlyRoutes from './routes/monthlyRoutes.js';
import adminUploadRoutes from './routes/adminUploadRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import auditRoutes from './routes/auditRoutes.js';
import apiKeyRoutes from './routes/apiKeyRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import searchRoutes from './routes/searchRoutes.js';

import { recordAudit } from './utils/auditLogger.js';

export function createApp() {
  const app = express();

  // Respect reverse proxy headers when deployed behind Nginx/Render/Vercel/Cloudflare
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  if (process.env.VERCEL_URL) {
    allowedOrigins.push(`https://${process.env.VERCEL_URL}`);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    allowedOrigins.push(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }
  const isDevOrTest = process.env.NODE_ENV !== 'production';
  const lanOriginRegex = /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/;

  app.use(
    cors({
      origin(origin, callback) {
        if (
          !origin ||
          allowedOrigins.includes(origin) ||
          (process.env.VERCEL && origin.endsWith('.vercel.app')) ||
          (isDevOrTest && lanOriginRegex.test(origin))
        ) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  const isTest = process.env.NODE_ENV === 'test';
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: isTest ? 5000 : 600,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many requests from this IP. Please slow down.' },
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: isTest ? 500 : 30,
    standardHeaders: true,
    legacyHeaders: false,
    handler: async (req, res) => {
      const email = req.body?.email ? String(req.body.email) : 'Unknown';
      await recordAudit({
        req,
        userCode: 'UNKNOWN',
        userName: email,
        userRole: 'GUEST',
        category: 'SECURITY',
        activityType: 'LOGIN_FAILED',
        description: `Rate-limited authentication attempt for ${email}`,
        status: 'ALERT',
        isSuspicious: true,
      });
      res.status(429).json({ message: 'Too many authentication attempts. Please wait 15 minutes.' });
    },
  });

  app.use('/api', apiLimiter);
  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/forgot-password', authLimiter);

  const uploadsDir = process.env.VERCEL
    ? path.join(os.tmpdir(), 'growthpilot-uploads')
    : path.resolve(process.cwd(), 'uploads');
  app.use('/uploads', express.static(uploadsDir));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'GROWTHPILOT API',
      tagline: 'Organize Smarter. Work Better. Grow Faster.',
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/projects', projectRoutes);
  app.use('/api/repository', repositoryRoutes);
  app.use('/api/clients', clientRoutes);
  app.use('/api/monthly', monthlyRoutes);
  app.use('/api/admin-uploads', adminUploadRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/audit', auditRoutes);
  app.use('/api/api-keys', apiKeyRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/settings', settingsRoutes);
  app.use('/api/search', searchRoutes);

  app.use((err, _req, res, _next) => {
    if (process.env.NODE_ENV !== 'test') {
      console.error('[GROWTHPILOT Error]:', err.message);
    }
    const status = err.status || (err.name === 'MulterError' ? 400 : 500);
    res.status(status).json({
      message: status >= 500 ? 'Internal server error' : err.message,
    });
  });

  return app;
}
