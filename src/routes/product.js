const express = require('express');
const { DEFAULT_ITEMS } = require('../store');
const { authRouter } = require('./auth');

const productRouter = express.Router();
const requireAuth = authRouter.requireAuth;

function getProgress(onboardingItems) {
  const total = DEFAULT_ITEMS.length;
  const completedCount = DEFAULT_ITEMS.reduce((acc, key) => acc + (onboardingItems[key] ? 1 : 0), 0);
  const percent = total === 0 ? 0 : Math.round((completedCount / total) * 100);
  return { completedCount, total, percent };
}

function getNextIncomplete(onboardingItems) {
  return DEFAULT_ITEMS.find((key) => !onboardingItems[key]) || null;
}

productRouter.get('/', requireAuth, (req, res) => {
  const store = req.app.locals.store;
  const state = store.getOnboardingState(req.userId);
  if (!state) return res.status(404).json({ error: 'user_not_found' });

  const nextItemKey = getNextIncomplete(state.items);
  const progress = getProgress(state.items);

  const bannerVisible = !state.activated && Boolean(nextItemKey);

  res.json({
    page: 'product_home',
    activated: state.activated,
    onboardingProgress: progress,
    activationPrompt: bannerVisible
      ? {
          type: 'banner',
          title: 'Finish setup to unlock your experience',
          description: 'Complete your next onboarding step without leaving this page.',
          cta: {
            label: 'Continue setup',
            href: `/onboarding/step/${nextItemKey}`,
            stepKey: nextItemKey
          }
        }
      : { visible: false }
  });
});

module.exports = { productRouter };
