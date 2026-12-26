import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import type { Request, Response, NextFunction } from 'express';
import firebaseConfig from '../firebase-applet-config.json';

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });

const adminAuth = getAuth(adminApp);

export interface AuthedRequest extends Request {
  user?: DecodedIdToken;
}

export async function requireFirebaseAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please sign in to use AI features.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token is missing.' });
    return;
  }
  try {
    req.user = await adminAuth.verifyIdToken(token);
    next();
  } catch {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
}

const rateMap = new Map<string, { count: number; resetAt: number }>();

export function aiRateLimiter(req: AuthedRequest, res: Response, next: NextFunction): void {
  const key = req.user?.uid || req.ip || 'anon';
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 30;
  const current = rateMap.get(key);
  if (!current || now > current.resetAt) {
    rateMap.set(key, { count: 1, resetAt: now + windowMs });
    next();
    return;
  }
  if (current.count >= maxRequests) {
    res.status(429).json({ error: 'Too many AI requests. Please wait a moment and try again.' });
    return;
  }
  current.count += 1;
  next();
}
