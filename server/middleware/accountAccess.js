import { randomBytes } from 'node:crypto';
import { siteAdmin } from '../config/siteAdmin.js';
import { findAccount } from '../services/accountStore.js';

const COOKIE_NAME = 'mini_canvas_session';
const SESSION_LIFETIME = 12 * 60 * 60 * 1000;
const sessions = new Map();

export function publicAccount({ id, name, email, role, status, createdAt, accessUpdatedAt }) {
  // Accounts created under the old approval policy can now sign in directly.
  return { id, name, email, role, status: status === 'pending' || status == null ? 'active' : status, createdAt, accessUpdatedAt };
}

function sessionToken(req) {
  return req.headers.cookie?.match(/(?:^|;\s*)mini_canvas_session=([A-Za-z0-9_-]{43})(?:;|$)/)?.[1];
}

function cookieOptions() {
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL) || Boolean(process.env.RENDER);
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'strict',
    path: '/api',
  };
}

export function startSession(req, res, account) {
  sessions.delete(sessionToken(req));
  const now = Date.now();
  for (const [token, session] of sessions) {
    if (session.expiresAt <= now) sessions.delete(token);
  }
  const token = randomBytes(32).toString('base64url');
  sessions.set(token, { id: account.id, email: account.email, expiresAt: now + SESSION_LIFETIME });
  res.clearCookie(COOKIE_NAME, { ...cookieOptions(), path: '/api/auth' });
  res.cookie(COOKIE_NAME, token, { ...cookieOptions(), maxAge: SESSION_LIFETIME });
  return publicAccount(account);
}

export function endSession(req, res) {
  sessions.delete(sessionToken(req));
  res.clearCookie(COOKIE_NAME, cookieOptions());
  res.clearCookie(COOKIE_NAME, { ...cookieOptions(), path: '/api/auth' });
}

export async function readSession(req) {
  const token = sessionToken(req);
  const session = sessions.get(token);
  if (!session || session.expiresAt <= Date.now()) {
    sessions.delete(token);
    return null;
  }
  const account = session.id === siteAdmin.id ? siteAdmin : await findAccount(session.email);
  if (!account || account.id !== session.id) {
    sessions.delete(token);
    return null;
  }
  return publicAccount(account);
}

export function requireTrustedOrigin(req, res, next) {
  const origin = req.get('Origin');
  const allowedOrigin = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
  if (origin && !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
    origin !== allowedOrigin) {
    return res.status(403).json({ message: 'This origin is not allowed to make changes.' });
  }
  next();
}

export function requireAccountAccess(role) {
  return async (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    try {
      const account = await readSession(req);
      if (!account) return res.status(401).json({ message: 'Sign in to continue.' });
      if (account.status !== 'active') return res.status(403).json({ message: 'Your account does not have canvas access.' });
      if (role && account.role !== role) return res.status(403).json({ message: 'Administrator access is required.' });
      req.account = account;
      next();
    } catch (error) {
      console.error('Access check failed:', error.code || error.name);
      res.status(503).json({ message: 'Account access could not be verified.' });
    }
  };
}
