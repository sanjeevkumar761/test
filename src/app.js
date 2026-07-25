const express = require('express');
const cookieParser = require('cookie-parser');
const { authRouter } = require('./routes/auth');
const { onboardingRouter } = require('./routes/onboarding');
const { meRouter } = require('./routes/me');

function createApp({ store } = {}) {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());

  app.locals.store = store;

  app.get('/healthz', (req, res) => res.status(200).json({ ok: true }));

  app.use('/auth', authRouter);
  app.use('/onboarding', onboardingRouter);
  app.use('/me', meRouter);

  // Fallback
  app.use((req, res) => res.status(404).json({ error: 'not_found' }));

  return app;
}

module.exports = { createApp };
