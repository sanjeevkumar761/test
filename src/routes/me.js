const express = require('express');
const { authRouter } = require('./auth');

const meRouter = express.Router();
const requireAuth = authRouter.requireAuth;

function getProgress(DEFAULT_ITEMS, onboardingItems) {
  const total = DEFAULT_ITEMS.length;
  const completedCount = DEFAULT_ITEMS.reduce((acc, key) => acc + (onboardingItems[key] ? 1 : 0), 0);
  const percent = total === 0 ? 0 : Math.round((completedCount / total) * 100);
  return { completedCount, total, percent };
}

meRouter.get('/', requireAuth, (req, res) => {
  const store = req.app.locals.store;
  const user = store.getUserById(req.userId);
  if (!user) return res.status(404).json({ error: 'user_not_found' });

  const progress = getProgress(store.DEFAULT_ITEMS || [], user.onboarding.items);

  res.json({
    id: user.id,
    email: user.email,
    activated: user.activated,
    onboardingProgress: progress
  });
});

module.exports = { meRouter };
