import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import UserSession from '../models/UserSession.js';
import { recordAudit } from '../utils/auditLogger.js';

export function getJwtSecret() {
  return process.env.JWT_SECRET || 'growthpilot-dev-jwt-secret-change-in-production';
}

export function extractToken(req) {
  // Prefer explicit per-tab Bearer token before shared browser cookies so Admin and User tabs do not overwrite each other
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  if (req.cookies?.gp_token) return req.cookies.gp_token;
  return null;
}

export async function requireAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ message: 'Authentication required. Please log in.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, getJwtSecret());
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        await recordAudit({
          req,
          category: 'AUTH',
          activityType: 'SESSION_EXPIRED',
          description: 'JWT token expired during API request',
          status: 'FAILURE',
        });
      }
      return res.status(401).json({ message: 'Session expired or invalid token. Please log in again.' });
    }

    if (decoded.sessionId) {
      const session = await UserSession.findOne({ sessionId: decoded.sessionId })
        .select('sessionId isActive expiresAt lastActivityAt')
        .lean();
      const now = new Date();
      if (!session || !session.isActive || session.expiresAt < now) {
        return res.status(401).json({ message: 'Session has been revoked or expired. Please log in again.' });
      }
      // Throttle session activity writes to at most once per 60s to avoid write contention on parallel requests
      if (!session.lastActivityAt || now - new Date(session.lastActivityAt) > 60_000) {
        UserSession.updateOne({ _id: session._id }, { $set: { lastActivityAt: now } }).catch(() => {});
      }
      req.sessionId = session.sessionId;
    }

    const user = await User.findById(decoded.id);
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'User account is disabled or does not exist.' });
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export async function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'ADMIN') {
    await recordAudit({
      req,
      user: req.user || null,
      category: 'SECURITY',
      activityType: 'UNAUTHORIZED_ADMIN_ACCESS',
      description: `Blocked non-admin access attempt to ${req.method} ${req.originalUrl}`,
      status: 'ALERT',
      isSuspicious: true,
    });
    return res.status(403).json({ message: 'Forbidden: Administrator permissions required.' });
  }
  next();
}
