const express = require('express');
const crypto = require('crypto');
const { DEFAULT_ITEMS } = require('../store');

const authRouter = express.Router();

function hashPassword(pw) {
  return crypto.createHash('sha256').update(String(pw)).digest('hex');
}

authRouter.post('/signup', (req, res) => {
  const store = req.app.locals.store;
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ error: 'missing_fields' });
  }

  try {
    const user = store.createUser({ email, passwordHash: hashPassword(password) });
    const token = store.createSession({ userId: user.id });
    res.cookie('session', token, { httpOnly: true, sameSite: 'lax' });
    res.status(201).json({ user: { id: user.id, email: user.email, activated: user.activated } });
  } catch (e) {
    if (e.code === 'email_in_use') {
      return res.status(409).json({ error: 'email_in_use' });
    }
    return res.status(500).json({ error: 'server_error' });
  }
});

authRouter.post('/signin', (req, res) => {
  const store = req.app.locals.store;
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ error: 'missing_fields' });
  }

  const user = store.getUserByEmail(email);
  if (!user) return res.status(401).json({ error: 'invalid_credentials' });
  if (user.passwordHash !== hashPassword(password)) return res.status(401).json({ error: 'invalid_credentials' });

  const token = store.createSession({ userId: user.id });
  res.cookie('session', token, { httpOnly: true, sameSite: 'lax' });
  res.status(200).json({ user: { id: user.id, email: user.email, activated: user.activated } });
});

// Simple auth middleware for other routes
function requireAuth(req, res, next) {
  const store = req.app.locals.store;
  const token = req.cookies?.session;
  if (!token) return res.status(401).json({ error: 'unauthorized' });

  const userId = store.getUserIdForToken(token);
  if (!userId) return res.status(401).json({ error: 'unauthorized' });

  req.userId = userId;
  next();
}

// Export middleware as property to avoid circular patterns
authRouter.requireAuth = requireAuth;

// Provide a small endpoint to show checklist item keys (useful for a demo page)
authRouter.get('/onboarding-items', (req, res) => {
  res.json({ items: DEFAULT_ITEMS });
});

module.exports = { authRouter };
