import { API, CV, readyCollaborator, register, selectedApplication, application, skillIds, startApi, stopApi } from './support/api';

describe('US-08 Collaborator profile and CV', () => {
  beforeAll(startApi);
  afterAll(stopApi);

  it('Given a collaborator, When adding a job title, Then it is created with rank 1', async () => {
    const { agent } = await register('collaborator');

    const res = await agent.post(`${API}/me/job-profiles`).send({ title: 'Designer UI' });

    expect(res.body).toMatchObject({ title: 'Designer UI', rank: 1 });
  });

  it('Given an existing job title, When adding the same title in other case, Then the duplicate is refused', async () => {
    const { agent } = await register('collaborator');
    await agent.post(`${API}/me/job-profiles`).send({ title: 'Designer UI' });

    const res = await agent.post(`${API}/me/job-profiles`).send({ title: 'designer ui' });

    expect(res.body.error.code).toBe('JOB_PROFILE_ALREADY_EXISTS');
  });

  it('Given five job titles, When adding a sixth, Then the limit is reported', async () => {
    const { agent } = await register('collaborator');
    for (const title of ['Titre 1', 'Titre 2', 'Titre 3', 'Titre 4', 'Titre 5']) await agent.post(`${API}/me/job-profiles`).send({ title });

    const res = await agent.post(`${API}/me/job-profiles`).send({ title: 'Titre 6' });

    expect(res.body.error.code).toBe('JOB_PROFILES_LIMIT');
  });

  it('Given three job titles, When deleting the first, Then the remaining ranks are renumbered', async () => {
    const { agent } = await register('collaborator');
    const first = await agent.post(`${API}/me/job-profiles`).send({ title: 'Titre 1' });
    for (const title of ['Titre 2', 'Titre 3']) await agent.post(`${API}/me/job-profiles`).send({ title });

    await agent.delete(`${API}/me/job-profiles/${first.body.id}`);

    expect((await agent.get(`${API}/me/job-profiles`)).body.map((p: { rank: number }) => p.rank)).toEqual([1, 2]);
  });

  it('Given a job title of another collaborator, When deleting it, Then it is not found', async () => {
    const other = await register('collaborator');
    const created = await other.agent.post(`${API}/me/job-profiles`).send({ title: 'Titre 1' });
    const { agent } = await register('collaborator');

    const res = await agent.delete(`${API}/me/job-profiles/${created.body.id}`);

    expect(res.status).toBe(404);
  });

  it('Given a delegator, When listing job titles, Then the collaborator role is required', async () => {
    const { agent } = await register('delegator');

    const res = await agent.get(`${API}/me/job-profiles`);

    expect(res.body.error.code).toBe('ROLE_NOT_OWNED');
  });

  it('Given a collaborator without a CV, When reading the CV, Then an empty CV is returned', async () => {
    const { agent } = await register('collaborator');

    const res = await agent.get(`${API}/me/cv`);

    expect(res.body).toEqual({ function: '', biography: '', experiences: [], skills: [] });
  });

  it('Given a CV with an ongoing experience and a skill listed twice, When saving it, Then it is stored once in contract format', async () => {
    const { agent } = await register('collaborator');
    const [skill] = await skillIds(agent);
    const body = { ...CV, biography: '', skills: [{ skill_id: skill }, { skill_id: skill, function: 'expert' }] };

    const res = await agent.put(`${API}/me/cv`).send(body);

    expect(res.body).toMatchObject({
      function: 'Designer',
      biography: '',
      experiences: [{ name: 'Agence X', start_date: '2023-01', end_date: null, activity: 'UI' }],
      skills: [{ skill_id: skill, function: '' }],
    });
  });

  it('Given a finished experience, When saving the CV, Then its end month is kept', async () => {
    const { agent } = await register('collaborator');
    const body = { function: 'Designer', experiences: [{ name: 'Agence Y', start_date: '2021-02', end_date: '2022-06' }] };

    const res = await agent.put(`${API}/me/cv`).send(body);

    expect(res.body.experiences[0]).toMatchObject({ end_date: '2022-06', activity: '' });
  });

  it('Given an experience ending before it starts, When saving the CV, Then the end date is refused', async () => {
    const { agent } = await register('collaborator');
    const body = { function: 'Designer', experiences: [{ name: 'Agence X', start_date: '2023-05', end_date: '2023-01' }] };

    const res = await agent.put(`${API}/me/cv`).send(body);

    expect(res.body.error.details).toEqual([{ field: 'experiences.0.end_date', code: 'BEFORE_START' }]);
  });

  it('Given a nested invalid month, When saving the CV, Then the nested field path is reported', async () => {
    const { agent } = await register('collaborator');
    const body = { function: 'Designer', experiences: [{ name: 'Agence X', start_date: 'mars 2023' }] };

    const res = await agent.put(`${API}/me/cv`).send(body);

    expect(res.body.error.details).toContainEqual({ field: 'experiences.0.start_date', code: 'INVALID_FORMAT' });
  });

  it('Given a collaborator with a CV, When reading the current user, Then the profile is completed', async () => {
    const { agent } = await readyCollaborator();

    const res = await agent.get(`${API}/me`);

    expect(res.body.profile_completed).toBe(true);
  });

  it('Given a collaborator, When a delegator reads the public profile without a task, Then name and title are shown', async () => {
    const collaborator = await readyCollaborator();
    const { agent } = await register('delegator');

    const res = await agent.get(`${API}/collaborators/${collaborator.user.id}/profile`);

    expect(res.body).toMatchObject({ full_name: 'Ama Doe', title: 'Designer UI', completed_tasks_count: 0 });
  });

  it('Given a submitted application, When the delegator reads the candidate profile, Then contact details stay hidden', async () => {
    const { delegator, collaborator, task } = await application();

    const res = await delegator.agent.get(`${API}/collaborators/${collaborator.user.id}/profile?task_id=${task.id}`);

    expect(res.body.email).toBeUndefined();
  });

  it('Given a selected application, When the delegator reads the candidate profile, Then contact details are shown', async () => {
    const { delegator, collaborator, task } = await selectedApplication();

    const res = await delegator.agent.get(`${API}/collaborators/${collaborator.user.id}/profile?task_id=${task.id}`);

    expect(res.body.email).toBe(collaborator.email);
  });

  it('Given a delegator account, When reading it as a collaborator profile, Then it is not found', async () => {
    const other = await register('delegator');
    const { agent } = await register('delegator');

    const res = await agent.get(`${API}/collaborators/${other.user.id}/profile`);

    expect(res.status).toBe(404);
  });
});
