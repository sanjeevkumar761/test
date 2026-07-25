const { nanoid } = require('nanoid');

const DEFAULT_ITEMS = [
  'create_profile',
  'connect_integration',
  'complete_quick_tutorial'
];

class InMemoryStore {
  constructor() {
    this.usersById = new Map();
    this.usersByEmail = new Map();
    this.sessionsByToken = new Map();

    // Expose for API helpers (non-essential but keeps changes minimal).
    this.DEFAULT_ITEMS = DEFAULT_ITEMS;
  }

  createUser({ email, passwordHash }) {
    if (this.usersByEmail.has(email)) {
      const err = new Error('email_in_use');
      err.code = 'email_in_use';
      throw err;
    }

    const id = nanoid();
    const user = {
      id,
      email,
      passwordHash,
      // onboarding state
      onboarding: {
        items: DEFAULT_ITEMS.reduce((acc, item) => {
          acc[item] = false;
          return acc;
        }, {}),
        completedAt: null
      },
      activated: false,
      createdAt: new Date().toISOString()
    };

    this.usersById.set(id, user);
    this.usersByEmail.set(email, user);
    return user;
  }

  getUserByEmail(email) {
    return this.usersByEmail.get(email) || null;
  }

  getUserById(id) {
    return this.usersById.get(id) || null;
  }

  setItemCompleted({ userId, itemKey }) {
    const user = this.getUserById(userId);
    if (!user) return null;

    if (!user.onboarding.items.hasOwnProperty(itemKey)) {
      const err = new Error('invalid_item');
      err.code = 'invalid_item';
      throw err;
    }

    user.onboarding.items[itemKey] = true;

    const allDone = Object.values(user.onboarding.items).every(Boolean);
    if (allDone && !user.activated) {
      user.activated = true;
      user.onboarding.completedAt = new Date().toISOString();
    }

    return user;
  }

  getOnboardingState(userId) {
    const user = this.getUserById(userId);
    if (!user) return null;

    return {
      activated: user.activated,
      items: { ...user.onboarding.items },
      completedAt: user.onboarding.completedAt
    };
  }

  createSession({ userId }) {
    const token = nanoid();
    this.sessionsByToken.set(token, userId);
    return token;
  }

  getUserIdForToken(token) {
    return this.sessionsByToken.get(token) || null;
  }

  // For tests
  clearAll() {
    this.usersById.clear();
    this.usersByEmail.clear();
    this.sessionsByToken.clear();
  }
}

module.exports = { InMemoryStore, DEFAULT_ITEMS };
