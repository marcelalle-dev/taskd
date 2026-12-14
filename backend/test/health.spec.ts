import { agent, API, startApi, stopApi } from './support/api';

describe('TECH-01 Health route', () => {
  beforeAll(startApi);
  afterAll(stopApi);

  it('Given a running API and database, When requesting the health route without a session, Then the status is ok', async () => {
    const client = agent();

    const res = await client.get(`${API}/health`);

    expect(res.body).toEqual({ status: 'ok' });
  });

  it('Given an unknown route, When requesting it, Then the error uses the contract format', async () => {
    const client = agent();

    const res = await client.get(`${API}/does-not-exist`);

    expect(res.body).toEqual({ error: { code: 'NOT_FOUND' } });
  });
});
