const express = require('express');
const { DEFAULT_ITEMS } = require('../store');
const { authRouter } = require('./auth');

const onboardingRouter = express.Router();
const requireAuth = authRouter.requireAuth;

function getProgress() {
  return DEFAULT_ITEMS.length;
}

onboardingRouter.get('/', requireAuth, (req, res) => {
  const store = req.app.locals.store;
  const state = store.getOnboardingState(req.userId);
  if (!state) return res.status(404).json({ error: 'user_not_found' });

  // Always include the canonical list of items for the first-run page.
  const orderedItems = DEFAULT_ITEMS.map((key) => ({ key, completed: Boolean(state.items[key]) }));

  res.json({ activated: state.activated, items: orderedItems, completedAt: state.completedAt });
});

// Step route used by the contextual CTA on core product pages.
onboardingRouter.get('/step/:itemKey', requireAuth, (req, res) => {
  const store = req.app.locals.store;
  const { itemKey } = req.params;

  if (!DEFAULT_ITEMS.includes(itemKey)) return res.status(400).json({ error: 'invalid_item' });

  const state = store.getOnboardingState(req.userId);
  if (!state) return res.status(404).json({ error: 'user_not_found' });

  res.json({
    itemKey,
    completed: Boolean(state.items[itemKey]),
    activated: state.activated
  });
});

onboardingRouter.post('/complete', requireAuth, (req, res) => {
  const store = req.app.locals.store;
  const { itemKey } = req.body || {};

  if (!itemKey) return res.status(400).json({ error: 'missing_itemKey' });
  if (!DEFAULT_ITEMS.includes(itemKey)) return res.status(400).json({ error: 'invalid_item' });

  try {
    store.setItemCompleted({ userId: req.userId, itemKey });
  } catch (e) {
    if (e.code === 'invalid_item') return res.status(400).json({ error: 'invalid_item' });
    return res.status(500).json({ error: 'server_error' });
  }

  const state = store.getOnboardingState(req.userId);
  const orderedItems = DEFAULT_ITEMS.map((key) => ({ key, completed: Boolean(state.items[key]) }));

  res.json({ activated: state.activated, items: orderedItems, completedAt: state.completedAt });
});

module.exports = { onboardingRouter };
