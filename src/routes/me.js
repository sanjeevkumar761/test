const express = require('express');
const { authRouter } = require('./auth');

const meRouter = express.Router();
const requireAuth = authRouter.requireAuth;

meRouter.get('/', requireAuth, (req, res) => {
  const store = req.app.locals.store;
  const user = store.getUserById(req.userId);
  if (!user) return res.status(404).json({ error: 'user_not_found' });

  res.json({
    id: user.id,
    email: user.email,
    activated: user.activated
  });
});

module.exports = { meRouter };
