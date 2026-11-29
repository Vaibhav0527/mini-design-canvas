import express from 'express';
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { siteAdmin } from '../config/siteAdmin.js';
import { createAccount, findAccount, readAdminPassword } from '../services/accountStore.js';
import { endSession, readSession, requireTrustedOrigin, startSession } from '../middleware/accountAccess.js';

const router = express.Router();
const deriveKey = promisify(scrypt);
const passwordCost = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const ATTEMPT_WINDOW = 60 * 1000;
const attemptsByAddress = new Map();

const asyncRoute = (handler) => (req, res, next) => handler(req, res).catch(next);

function stringValue(value) {
  return typeof value === 'string' ? value : '';
}

function normalizeEmail(value) {
  return stringValue(value).trim().toLowerCase();
}

function allowAttempt(req, res, next) {
  const now = Date.now();
  for (const [address, entry] of attemptsByAddress) {
    if (entry.expiresAt <= now) attemptsByAddress.delete(address);
  }
  const entry = attemptsByAddress.get(req.ip) || { count: 0, expiresAt: now + ATTEMPT_WINDOW };
  if (entry.count >= 15) {
    res.set('Retry-After', String(Math.ceil((entry.expiresAt - now) / 1000)));
    return res.status(429).json({ message: 'Too many attempts. Try again in a minute.' });
  }
  entry.count += 1;
  attemptsByAddress.set(req.ip, entry);
  next();
}

function matchesPassword(supplied, expected) {
  const digest = (value) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(supplied), digest(expected));
}

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
router.use(requireTrustedOrigin);
router.use(express.json({ limit: '8kb' }));

router.post('/register/user', allowAttempt, asyncRoute(async (req, res) => {
  const body = req.body || {};
  const name = stringValue(body.name).trim();
  const email = normalizeEmail(body.email);
  const password = stringValue(body.password);
  if (!name || name.length > 80) {
    return res.status(400).json({ message: 'Enter a name between 1 and 80 characters.' });
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: 'Enter a valid email address.' });
  }
  if (password.length < 8 || password.length > 128) {
    return res.status(400).json({ message: 'Use a password between 8 and 128 characters.' });
  }
  if (email === siteAdmin.email || await findAccount(email)) {
    return res.status(409).json({ message: 'An account already uses this email. Sign in to continue.' });
  }

  const salt = randomBytes(16).toString('hex');
  const passwordHash = (await deriveKey(password, salt, 64, passwordCost)).toString('hex');
  const account = {
    id: randomUUID(), name, email, role: 'user', salt, passwordHash,
    status: 'active',
    createdAt: new Date().toISOString(),
  };
  if (!await createAccount(account)) {
    return res.status(409).json({ message: 'An account already uses this email. Sign in to continue.' });
  }
  res.status(201).json({ user: startSession(req, res, account) });
}));

router.post('/login', allowAttempt, asyncRoute(async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const password = stringValue(req.body?.password);
  if (!email || email.length > 254 || !password || password.length > 128) {
    return res.status(400).json({ message: 'Enter your email address and password.' });
  }

  if (email === siteAdmin.email) {
    const expected = await readAdminPassword();
    if (!expected || !matchesPassword(password, expected)) {
      return res.status(401).json({ message: 'Email or password is incorrect.' });
    }
    return res.json({ user: startSession(req, res, siteAdmin) });
  }

  const account = await findAccount(email);
  const salt = account?.salt || '0'.repeat(32);
  const passwordKey = await deriveKey(password, salt, 64, passwordCost);
  const storedKey = account ? Buffer.from(account.passwordHash, 'hex') : Buffer.alloc(64);
  if (!timingSafeEqual(passwordKey, storedKey) || !account) {
    return res.status(401).json({ message: 'Email or password is incorrect.' });
  }
  res.json({ user: startSession(req, res, account) });
}));

router.get('/session', asyncRoute(async (req, res) => {
  res.json({ user: await readSession(req) });
}));

router.post('/logout', (req, res) => {
  endSession(req, res);
  res.sendStatus(204);
});

router.use((error, req, res, next) => {
  if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid account request.' });
  if (error.type === 'entity.too.large') return res.status(413).json({ message: 'Account request is too large.' });
  console.error('Account request failed:', error.code || error.name);
  res.status(500).json({ message: 'The account service is temporarily unavailable.' });
});

export default router;
