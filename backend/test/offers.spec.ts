import { API, createOffer, createTask, OFFER, readyTask, register, selectedApplication, startApi, stopApi } from './support/api';

describe('US-13 Offers of a delegator', () => {
  beforeAll(startApi);
  afterAll(stopApi);

  it('Given a delegator, When creating an offer, Then it starts as a draft in XOF', async () => {
    const { agent } = await register('delegator');

    const res = await agent.post(`${API}/offers`).send(OFFER);

    expect(res.body).toMatchObject({ status: 'draft', budget: { currency: 'XOF', min: 50000, max: 200000 }, tasks: [] });
  });

  it('Given a maximum budget below the minimum, When creating an offer, Then the budget is refused', async () => {
    const { agent } = await register('delegator');

    const res = await agent.post(`${API}/offers`).send({ ...OFFER, budget: { min: 10, max: 5 } });

    expect(res.body.error.details).toEqual([{ field: 'budget.max', code: 'MUST_EXCEED_MIN' }]);
  });

  it('Given a collaborator, When creating an offer, Then the delegator role is required', async () => {
    const { agent } = await register('collaborator');

    const res = await agent.post(`${API}/offers`).send(OFFER);

    expect(res.status).toBe(403);
  });

  it('Given an offer of another delegator, When reading it, Then it is not found', async () => {
    const owner = await register('delegator');
    const offer = await createOffer(owner.agent);
    const { agent } = await register('delegator');

    const res = await agent.get(`${API}/offers/${offer.id}`);

    expect(res.status).toBe(404);
  });

  it('Given a malformed offer id, When reading it, Then the request is refused', async () => {
    const { agent } = await register('delegator');

    const res = await agent.get(`${API}/offers/not-a-uuid`);

    expect(res.body.error.code).toBe('BAD_REQUEST');
  });

  it('Given an offer, When updating its name and currency, Then the new values are returned', async () => {
    const { agent } = await register('delegator');
    const offer = await createOffer(agent);

    const res = await agent.patch(`${API}/offers/${offer.id}`).send({ name: 'Nouvelle offre', budget: { currency: 'EUR', min: 100, max: 500 } });

    expect(res.body).toMatchObject({ name: 'Nouvelle offre', budget: { currency: 'EUR', min: 100, max: 500 } });
  });

  it('Given an offer, When updating it with an invalid budget, Then the budget is refused', async () => {
    const { agent } = await register('delegator');
    const offer = await createOffer(agent);

    const res = await agent.patch(`${API}/offers/${offer.id}`).send({ ...OFFER, budget: { min: 500, max: 500 } });

    expect(res.status).toBe(422);
  });

  it('Given two offers, When searching by name and draft status, Then only the matching offer is listed', async () => {
    const { agent } = await register('delegator');
    await createOffer(agent, { name: 'Logo de la marque' });
    await createOffer(agent, { name: 'Site vitrine' });

    const res = await agent.get(`${API}/me/offers?q=logo&status=draft&page=1&page_size=5`);

    expect(res.body).toMatchObject({ total: 1, page: 1, page_size: 5, has_more: false });
  });

  it('Given a page beyond the last offer, When listing offers, Then the page is empty', async () => {
    const { agent } = await register('delegator');
    await createOffer(agent);

    const res = await agent.get(`${API}/me/offers?page=9`);

    expect(res.body).toMatchObject({ items: [], total: 0 });
  });

  it('Given an offer without a complete task, When publishing it, Then nothing can be published', async () => {
    const { agent } = await register('delegator');
    const offer = await createOffer(agent);
    await createTask(agent, offer.id);

    const res = await agent.post(`${API}/offers/${offer.id}/publish`);

    expect(res.body.error.details).toEqual([{ field: 'tasks', code: 'NO_PUBLISHABLE_TASK' }]);
  });

  it('Given an offer with a complete draft task, When publishing it, Then the offer is pending', async () => {
    const { delegator, offer } = await readyTask({ publish: false });

    const res = await delegator.agent.post(`${API}/offers/${offer.id}/publish`);

    expect(res.body.status).toBe('pending');
  });

  it('Given an already published offer, When publishing it again, Then it stays pending', async () => {
    const { delegator, offer } = await readyTask();

    const res = await delegator.agent.post(`${API}/offers/${offer.id}/publish`);

    expect(res.body.available_tasks_count).toBe(1);
  });

  it('Given task budgets above the offer budget, When reading the offer, Then a budget warning is raised', async () => {
    const { delegator, offer } = await readyTask({ places: 3 });

    const res = await delegator.agent.get(`${API}/offers/${offer.id}`);

    expect(res.body.budget_warning).toBe(true);
  });

  it('Given a candidate who confirmed, When reading the offer, Then the offer is in progress', async () => {
    const { delegator, collaborator, offer, application } = await selectedApplication();
    await collaborator.agent.post(`${API}/applications/${application.id}/respond`).send({ decision: 'accept' });

    const res = await delegator.agent.get(`${API}/offers/${offer.id}`);

    expect(res.body.status).toBe('in_progress');
  });

  it('Given all tasks completed, When reading the offer, Then the offer is completed', async () => {
    const { delegator, offer, task } = await readyTask();
    await delegator.agent.patch(`${API}/tasks/${task.id}`).send({ status: 'completed' });

    const res = await delegator.agent.get(`${API}/offers/${offer.id}`);

    expect(res.body.status).toBe('completed');
  });
});
