import { API, application, readyCollaborator, readyTask, register, selectedApplication, sql, startApi, stopApi } from './support/api';

describe('US-17 Applications to a task', () => {
  beforeAll(startApi);
  afterAll(stopApi);

  it('Given a collaborator without a CV, When applying, Then the profile is incomplete', async () => {
    const { task } = await readyTask();
    const { agent } = await register('collaborator');

    const res = await agent.post(`${API}/tasks/${task.id}/applications`).send({});

    expect(res.body.error.code).toBe('PROFILE_INCOMPLETE');
  });

  it('Given a task without quiz, When applying, Then the application is submitted directly', async () => {
    const { task } = await readyTask();
    const { agent } = await readyCollaborator();

    const res = await agent.post(`${API}/tasks/${task.id}/applications`).send({ motivation_message: '  Motivée  ' });

    expect(res.body).toMatchObject({ application: { status: 'submitted', motivation_message: 'Motivée', candidate: { title: 'Designer UI' } }, quiz_attempt: null });
  });

  it('Given a task with a quiz, When applying, Then the application waits for the quiz', async () => {
    const { task } = await readyTask({ quiz: true });
    const { agent } = await readyCollaborator();

    const res = await agent.post(`${API}/tasks/${task.id}/applications`).send({});

    expect(res.body).toMatchObject({ application: { status: 'pending_quiz' }, quiz_attempt: { questions_count: 2 } });
  });

  it('Given an application already sent, When applying again, Then the duplicate is refused', async () => {
    const { collaborator, task } = await application();

    const res = await collaborator.agent.post(`${API}/tasks/${task.id}/applications`).send({});

    expect(res.body.error.code).toBe('ALREADY_APPLIED');
  });

  it('Given a draft task, When applying, Then the task is not open', async () => {
    const { task } = await readyTask({ publish: false });
    const { agent } = await readyCollaborator();

    const res = await agent.post(`${API}/tasks/${task.id}/applications`).send({});

    expect(res.body.error.code).toBe('TASK_NOT_OPEN');
  });

  it('Given an unknown task, When applying, Then it is not found', async () => {
    const { agent } = await readyCollaborator();

    const res = await agent.post(`${API}/tasks/00000000-0000-4000-8000-000000000000/applications`).send({});

    expect(res.status).toBe(404);
  });

  it('Given a delegator who is also a collaborator, When applying to an own task, Then it is refused', async () => {
    const { delegator, task } = await readyTask();
    await sql('INSERT INTO identity.collaborators (user_id) VALUES ($1)', [delegator.user.id]);
    await delegator.agent.put(`${API}/me/cv`).send({ function: 'Cheffe de projet' });

    const res = await delegator.agent.post(`${API}/tasks/${task.id}/applications`).send({});

    expect(res.body.error.code).toBe('OWN_TASK');
  });

  it('Given the only place taken, When another collaborator applies, Then no place is left', async () => {
    const { collaborator, application: app, task } = await selectedApplication();
    await collaborator.agent.post(`${API}/applications/${app.id}/respond`).send({ decision: 'accept' });
    await sql(`UPDATE offer.tasks SET status = 'published' WHERE id = $1`, [task.id]);
    const { agent } = await readyCollaborator();

    const res = await agent.post(`${API}/tasks/${task.id}/applications`).send({});

    expect(res.body.error.code).toBe('NO_PLACES_LEFT');
  });

  it('Given a sent application, When withdrawing it, Then the delegator no longer sees it', async () => {
    const { collaborator, delegator, application: app, task } = await application();
    await collaborator.agent.delete(`${API}/applications/${app.id}`);

    const res = await delegator.agent.get(`${API}/tasks/${task.id}/applications`);

    expect(res.body).toEqual([]);
  });

  it('Given a withdrawn application, When withdrawing it again, Then the application is closed', async () => {
    const { collaborator, application: app } = await application();
    await collaborator.agent.delete(`${API}/applications/${app.id}`);

    const res = await collaborator.agent.delete(`${API}/applications/${app.id}`);

    expect(res.body.error.code).toBe('APPLICATION_CLOSED');
  });

  it('Given an application of someone else, When withdrawing it, Then it is not found', async () => {
    const { application: app } = await application();
    const { agent } = await register('collaborator');

    const res = await agent.delete(`${API}/applications/${app.id}`);

    expect(res.status).toBe(404);
  });

  it('Given a submitted application, When accepting it within the budget, Then the candidate is selected with a deadline to answer', async () => {
    const { delegator, application: app } = await application();

    const res = await delegator.agent.post(`${API}/applications/${app.id}/accept`).send({ agreed_amount: 80000 });

    expect(res.body).toMatchObject({ status: 'selected', agreed_amount: 80000, respond_before: expect.any(String) });
  });

  it('Given a submitted application, When accepting it outside the budget, Then the amount is refused', async () => {
    const { delegator, application: app } = await application();

    const res = await delegator.agent.post(`${API}/applications/${app.id}/accept`).send({ agreed_amount: 1 });

    expect(res.body.error.details).toEqual([{ field: 'agreed_amount', code: 'OUT_OF_BUDGET' }]);
  });

  it('Given an application waiting for its quiz, When accepting it, Then it is not submitted yet', async () => {
    const { delegator, application: app } = await application({ quiz: true, answer: false });

    const res = await delegator.agent.post(`${API}/applications/${app.id}/accept`).send({ agreed_amount: 80000 });

    expect(res.body.error.code).toBe('APPLICATION_NOT_SUBMITTED');
  });

  it('Given an application to a task of another delegator, When accepting it, Then it is not found', async () => {
    const { application: app } = await application();
    const { agent } = await register('delegator');

    const res = await agent.post(`${API}/applications/${app.id}/accept`).send({ agreed_amount: 80000 });

    expect(res.status).toBe(404);
  });

  it('Given a submitted application, When rejecting it with a reason, Then it is rejected', async () => {
    const { delegator, application: app } = await application();

    const res = await delegator.agent.post(`${API}/applications/${app.id}/reject`).send({ reason: 'Profil trop junior' });

    expect(res.body.status).toBe('rejected');
  });

  it('Given a rejected application, When listing with rejected ones, Then it is listed', async () => {
    const { delegator, application: app, task } = await application();
    await delegator.agent.post(`${API}/applications/${app.id}/reject`).send({});

    const res = await delegator.agent.get(`${API}/tasks/${task.id}/applications?include_rejected=true`);

    expect(res.body.map((a: { status: string }) => a.status)).toEqual(['rejected']);
  });

  it('Given a rejected application, When rejecting it again, Then the application is closed', async () => {
    const { delegator, application: app } = await application();
    await delegator.agent.post(`${API}/applications/${app.id}/reject`).send({});

    const res = await delegator.agent.post(`${API}/applications/${app.id}/reject`).send({});

    expect(res.body.error.code).toBe('APPLICATION_CLOSED');
  });

  it('Given a finished quiz, When asking for a new attempt, Then the application waits for the quiz again', async () => {
    const { delegator, application: app, task } = await application({ quiz: true });
    await delegator.agent.post(`${API}/applications/${app.id}/retest`);

    const res = await delegator.agent.get(`${API}/tasks/${task.id}/applications`);

    expect(res.body[0].status).toBe('pending_quiz');
  });

  it('Given a task without quiz, When asking for a new attempt, Then there is no quiz to retake', async () => {
    const { delegator, application: app } = await application();

    const res = await delegator.agent.post(`${API}/applications/${app.id}/retest`);

    expect(res.body.error.code).toBe('TASK_HAS_NO_QUIZ');
  });

  it('Given a selected application, When asking for a new attempt, Then the application is closed', async () => {
    const { delegator, application: app } = await selectedApplication();

    const res = await delegator.agent.post(`${API}/applications/${app.id}/retest`);

    expect(res.body.error.code).toBe('APPLICATION_CLOSED');
  });

  it('Given a selection on the only place, When the candidate confirms, Then the task is assigned', async () => {
    const { collaborator, delegator, application: app, task } = await selectedApplication();
    await collaborator.agent.post(`${API}/applications/${app.id}/respond`).send({ decision: 'accept' });

    const res = await delegator.agent.get(`${API}/tasks/${task.id}`);

    expect(res.body.status).toBe('assigned');
  });

  it('Given a selection, When the candidate declines, Then the application is declined', async () => {
    const { collaborator, application: app } = await selectedApplication();

    const res = await collaborator.agent.post(`${API}/applications/${app.id}/respond`).send({ decision: 'decline' });

    expect(res.body.status).toBe('declined');
  });

  it('Given a submitted application, When the candidate answers, Then it is not selected', async () => {
    const { collaborator, application: app } = await application();

    const res = await collaborator.agent.post(`${API}/applications/${app.id}/respond`).send({ decision: 'accept' });

    expect(res.body.error.code).toBe('APPLICATION_NOT_SELECTED');
  });

  it('Given a selection past its answer deadline, When the candidate confirms, Then the selection has expired', async () => {
    const { collaborator, application: app } = await selectedApplication();
    await sql(`UPDATE offer.task_applications SET respond_before = now() - interval '1 minute' WHERE id = $1`, [app.id]);

    const res = await collaborator.agent.post(`${API}/applications/${app.id}/respond`).send({ decision: 'accept' });

    expect(res.body.error.code).toBe('SELECTION_EXPIRED');
  });

  it('Given an unknown application, When answering a selection, Then it is not found', async () => {
    const { agent } = await register('collaborator');

    const res = await agent.post(`${API}/applications/00000000-0000-4000-8000-000000000000/respond`).send({ decision: 'accept' });

    expect(res.status).toBe(404);
  });

  it('Given the only place already confirmed, When a second selected candidate confirms, Then no place is left', async () => {
    const ready = await selectedApplication();
    const second = await readyCollaborator();
    const applied = await second.agent.post(`${API}/tasks/${ready.task.id}/applications`).send({});
    await ready.delegator.agent.post(`${API}/applications/${applied.body.application.id}/accept`).send({ agreed_amount: 70000 });
    await ready.collaborator.agent.post(`${API}/applications/${ready.application.id}/respond`).send({ decision: 'accept' });

    const res = await second.agent.post(`${API}/applications/${applied.body.application.id}/respond`).send({ decision: 'accept' });

    expect(res.body.error.code).toBe('NO_PLACES_LEFT');
  });
});
