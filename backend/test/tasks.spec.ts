import { agent as anonymous, API, application, createOffer, createTask, inDays, readyTask, register, skillIds, sql, startApi, stopApi } from './support/api';

describe('US-13 Tasks of an offer', () => {
  beforeAll(startApi);
  afterAll(stopApi);

  it('Given an offer, When adding a task, Then it starts as a draft with the offer budget', async () => {
    const { agent } = await register('delegator');
    const offer = await createOffer(agent);

    const task = await createTask(agent, offer.id);

    expect(task).toMatchObject({ status: 'draft', budget: { min: 50000, max: 200000 } });
  });

  it('Given a deadline today, When adding a task, Then the deadline is too soon', async () => {
    const { agent } = await register('delegator');
    const offer = await createOffer(agent);

    const res = await agent.post(`${API}/offers/${offer.id}/tasks`).send({ name: 'Tâche du jour', description: 'Une description suffisamment longue pour passer.', deadline: inDays(0) });

    expect(res.body.error.details).toEqual([{ field: 'deadline', code: 'TOO_SOON' }]);
  });

  it('Given a task name already used in the offer, When adding a task with it, Then the name conflict is reported', async () => {
    const { agent } = await register('delegator');
    const offer = await createOffer(agent);
    await createTask(agent, offer.id, { name: 'Maquette accueil' });

    const res = await agent.post(`${API}/offers/${offer.id}/tasks`).send({ name: 'Maquette accueil', description: 'Une description suffisamment longue pour passer.', deadline: inDays(3) });

    expect(res.body.error.code).toBe('TASK_NAME_ALREADY_USED');
  });

  it('Given an offer of another delegator, When adding a task to it, Then it is not found', async () => {
    const owner = await register('delegator');
    const offer = await createOffer(owner.agent);
    const { agent } = await register('delegator');

    const res = await agent.post(`${API}/offers/${offer.id}/tasks`).send({ name: 'Maquette accueil', description: 'Une description suffisamment longue pour passer.', deadline: inDays(3) });

    expect(res.status).toBe(404);
  });

  it('Given a task of another delegator, When reading it, Then it is not found', async () => {
    const { task } = await readyTask();
    const { agent } = await register('delegator');

    const res = await agent.get(`${API}/tasks/${task.id}`);

    expect(res.status).toBe(404);
  });

  it('Given a task, When completing the second wizard step, Then skills, level and budget are saved', async () => {
    const { agent } = await register('delegator');
    const offer = await createOffer(agent);
    const task = await createTask(agent, offer.id);
    const skills = await skillIds(agent);

    const res = await agent.patch(`${API}/tasks/${task.id}`).send({ skill_ids: [skills[0], skills[0]], required_level: 'advanced', budget: { min: 1000, max: 2000 }, deadline: inDays(5), name: 'Nom revu', description: 'Une nouvelle description assez longue pour passer.' });

    expect(res.body).toMatchObject({ name: 'Nom revu', required_level: 'advanced', skills: [{ id: skills[0] }], budget: { min: 1000, max: 2000 } });
  });

  it('Given a task, When renaming it to the name of another task of the offer, Then the name conflict is reported', async () => {
    const { agent } = await register('delegator');
    const offer = await createOffer(agent);
    await createTask(agent, offer.id, { name: 'Première tâche' });
    const second = await createTask(agent, offer.id);

    const res = await agent.patch(`${API}/tasks/${second.id}`).send({ name: 'Première tâche' });

    expect(res.status).toBe(409);
  });

  it('Given a task, When setting a maximum budget equal to the minimum, Then the budget is refused', async () => {
    const { agent } = await register('delegator');
    const offer = await createOffer(agent);
    const task = await createTask(agent, offer.id);

    const res = await agent.patch(`${API}/tasks/${task.id}`).send({ budget: { min: 1000, max: 1000 } });

    expect(res.body.error.details).toEqual([{ field: 'budget.max', code: 'MUST_EXCEED_MIN' }]);
  });

  it('Given a draft task, When marking it completed, Then the task must be published first', async () => {
    const { agent } = await register('delegator');
    const offer = await createOffer(agent);
    const task = await createTask(agent, offer.id);

    const res = await agent.patch(`${API}/tasks/${task.id}`).send({ status: 'completed' });

    expect(res.body.error.code).toBe('TASK_NOT_PUBLISHED');
  });

  it('Given two confirmed candidates, When reducing the places to one, Then the places cannot go below the accepted count', async () => {
    const ready = await application({ places: 2 });
    const second = await register('collaborator');
    await second.agent.put(`${API}/me/cv`).send({ function: 'Designer' });
    const applied = await second.agent.post(`${API}/tasks/${ready.task.id}/applications`).send({});
    for (const [who, id] of [[ready.collaborator, ready.application.id], [second, applied.body.application.id]] as const) { await ready.delegator.agent.post(`${API}/applications/${id}/accept`).send({ agreed_amount: 80000 }); await who.agent.post(`${API}/applications/${id}/respond`).send({ decision: 'accept' }); }

    const res = await ready.delegator.agent.patch(`${API}/tasks/${ready.task.id}`).send({ places_count: 1 });

    expect(res.body.error.details).toEqual([{ field: 'places_count', code: 'BELOW_ACCEPTED' }]);
  });

  it('Given a draft task without skills, When publishing it, Then skills are required', async () => {
    const { agent } = await register('delegator');
    const offer = await createOffer(agent);
    const task = await createTask(agent, offer.id);

    const res = await agent.post(`${API}/tasks/${task.id}/publish`);

    expect(res.body.error.details).toEqual([{ field: 'skill_ids', code: 'REQUIRED' }]);
  });

  it('Given a draft task whose deadline has passed, When publishing it, Then the deadline is refused', async () => {
    const { delegator, task } = await readyTask({ publish: false });
    await sql(`UPDATE offer.tasks SET deadline = now() - interval '1 day' WHERE id = $1`, [task.id]);

    const res = await delegator.agent.post(`${API}/tasks/${task.id}/publish`);

    expect(res.body.error.details).toEqual([{ field: 'deadline', code: 'IN_THE_PAST' }]);
  });

  it('Given a complete draft task, When publishing it, Then it is published', async () => {
    const { delegator, task } = await readyTask({ publish: false });

    const res = await delegator.agent.post(`${API}/tasks/${task.id}/publish`);

    expect(res.body.status).toBe('published');
  });

  it('Given a published task, When publishing it again, Then it stays published', async () => {
    const { delegator, task } = await readyTask();

    const res = await delegator.agent.post(`${API}/tasks/${task.id}/publish`);

    expect(res.body.status).toBe('published');
  });

  it('Given a published task, When a collaborator lists open tasks for its skill, Then the task is listed', async () => {
    const { task, skills } = await readyTask();
    const { agent } = await register('collaborator');

    const res = await agent.get(`${API}/open-tasks?skill_ids=${skills[0]}&q=${encodeURIComponent(task.name)}`);

    expect(res.body.items.map((t: { id: string }) => t.id)).toEqual([task.id]);
  });

  it('Given a published task with a quiz, When a collaborator opens it, Then the detail shows the quiz and the delegator', async () => {
    const { task } = await readyTask({ quiz: true });
    const { agent } = await register('collaborator');

    const res = await agent.get(`${API}/open-tasks/${task.id}`);

    expect(res.body).toMatchObject({ id: task.id, has_quiz: true, already_applied: false, delegator_reviews: [] });
  });

  it('Given a draft task, When a collaborator opens it, Then it is not found', async () => {
    const { task } = await readyTask({ publish: false });
    const { agent } = await register('collaborator');

    const res = await agent.get(`${API}/open-tasks/${task.id}`);

    expect(res.status).toBe(404);
  });

  it('Given a page beyond the open tasks, When listing them, Then the page is empty', async () => {
    const { agent } = await register('collaborator');

    const res = await agent.get(`${API}/open-tasks?page=100000`);

    expect(res.body).toMatchObject({ items: [], total: 0 });
  });

  it('Given no session, When listing open tasks, Then the request is unauthenticated', async () => {
    const client = anonymous();

    const res = await client.get(`${API}/open-tasks`);

    expect(res.status).toBe(401);
  });
});
