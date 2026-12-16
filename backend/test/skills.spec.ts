import { API, register, startApi, stopApi } from './support/api';

describe('US-51 Skills referential', () => {
  beforeAll(startApi);
  afterAll(stopApi);

  it('Given the seeded referential, When listing skills, Then skills are returned', async () => {
    const { agent } = await register('delegator');

    const res = await agent.get(`${API}/skills`);

    expect(res.body.length).toBeGreaterThan(0);
  });

  it('Given a search text, When listing skills, Then only matching skills are returned', async () => {
    const { agent } = await register('collaborator');

    const res = await agent.get(`${API}/skills?q=d%C3%A9veloppement`);

    expect(res.body.map((skill: { name: string }) => skill.name)).toEqual(['Développement mobile', 'Développement web']);
  });
});
