const request = require('supertest');
const { createApp } = require('../src/app');
const { InMemoryStore, DEFAULT_ITEMS } = require('../src/store');

describe('slice 2: contextual activation prompt + CTA on core product page', () => {
  function setup() {
    const store = new InMemoryStore();
    const app = createApp({ store });
    return { app, store };
  }

  test('shows banner with CTA for next incomplete step; completing the step updates banner and activation state', async () => {
    const { app } = setup();

    const email = 'partial.user@example.com';
    const password = 'password123';

    await request(app)
      .post('/auth/signup')
      .send({ email, password })
      .expect(201);

    const agent = request.agent(app);
    await agent
      .post('/auth/signin')
      .send({ email, password })
      .expect(200);

    // Mark first item completed -> user is partially onboarded.
    await agent
      .post('/onboarding/complete')
      .send({ itemKey: DEFAULT_ITEMS[0] })
      .expect(200);

    // Visit core product page and verify contextual prompt for next step.
    const product1 = await agent.get('/product').expect(200);
    expect(product1.body.activated).toBe(false);
    expect(product1.body.onboardingProgress.completedCount).toBe(1);
    expect(product1.body.activationPrompt.visible).toBeUndefined();

    const expectedNextKey = DEFAULT_ITEMS[1];
    // Our API returns {type, title...} when visible, otherwise {visible:false}
    expect(product1.body.activationPrompt).toHaveProperty('cta');
    expect(product1.body.activationPrompt.cta.stepKey).toBe(expectedNextKey);
    expect(product1.body.activationPrompt.cta.href).toBe(`/onboarding/step/${expectedNextKey}`);

    // Clicking CTA opens exact onboarding step route.
    const step = await agent.get(product1.body.activationPrompt.cta.href).expect(200);
    expect(step.body.itemKey).toBe(expectedNextKey);
    expect(step.body.completed).toBe(false);
    expect(step.body.activated).toBe(false);

    // Complete the step.
    await agent
      .post('/onboarding/complete')
      .send({ itemKey: expectedNextKey })
      .expect(200);

    // Banner should now advance to the next incomplete step.
    const product2 = await agent.get('/product').expect(200);
    expect(product2.body.activated).toBe(false);
    expect(product2.body.onboardingProgress.completedCount).toBe(2);
    expect(product2.body.activationPrompt.cta.stepKey).toBe(DEFAULT_ITEMS[2]);

    // Activation should still be false until final checklist completion.
    const me = await agent.get('/me').expect(200);
    expect(me.body.activated).toBe(false);
    expect(me.body.onboardingProgress.completedCount).toBe(2);
  });
});
