const request = require('supertest');
const { createApp } = require('../src/app');
const { InMemoryStore } = require('../src/store');

function setup() {
  const store = new InMemoryStore();
  const app = createApp({ store });
  return { app, store };
}

describe('first-run onboarding checklist + activation', () => {
  test('new user lands on onboarding checklist with 3 items; completing all triggers activation', async () => {
    const { app } = setup();

    const email = 'new.user@example.com';
    const password = 'password123';

    // Sign up
    const signupRes = await request(app)
      .post('/auth/signup')
      .send({ email, password })
      .expect(201);

    expect(signupRes.body.user.activated).toBe(false);

    // Fetch onboarding
    const onboarding1 = await request(app)
      .get('/onboarding')
      .expect(200);

    expect(onboarding1.body.activated).toBe(false);
    expect(onboarding1.body.items).toHaveLength(3);
    expect(onboarding1.body.items.every((i) => typeof i.key === 'string')).toBe(true);
    expect(onboarding1.body.items.every((i) => i.completed === false)).toBe(true);

    const agent = request.agent(app);

    // agent needs cookie; re-signin with agent to keep session
    await agent
      .post('/auth/signin')
      .send({ email, password })
      .expect(200);

    // Complete each item and verify real-time checklist update + final activation
    for (const itemKey of onboarding1.body.items.map((i) => i.key)) {
      const res = await agent
        .post('/onboarding/complete')
        .send({ itemKey })
        .expect(200);

      // exactly that item should now be completed
      const completedKeys = res.body.items.filter((i) => i.completed).map((i) => i.key);
      expect(completedKeys).toContain(itemKey);

      // activation should only be true after last item
      const isLast = itemKey === onboarding1.body.items[onboarding1.body.items.length - 1].key;
      if (isLast) {
        expect(res.body.activated).toBe(true);
      } else {
        expect(res.body.activated).toBe(false);
      }
    }

    // Verify activation flag via user settings API
    const me = await agent.get('/me').expect(200);
    expect(me.body.activated).toBe(true);
  });
});
