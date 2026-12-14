import { agent, API, registration, startApi, stopApi } from './support/api';

describe('US-04 Register as a collaborator', () => {
  beforeAll(startApi);
  afterAll(stopApi);

  it('Given valid collaborator details, When registering, Then the account only has the collaborator role', async () => {
    const body = registration('collaborator');

    const res = await agent().post(`${API}/auth/register`).send(body);

    expect(res.body.roles).toEqual(['collaborator']);
  });

  it('Given a new collaborator without a CV, When registering, Then the profile is not completed', async () => {
    const body = registration('collaborator');

    const res = await agent().post(`${API}/auth/register`).send(body);

    expect(res.body.profile_completed).toBe(false);
  });

  it('Given an empty first name, When registering, Then the first name is reported as required', async () => {
    const body = registration('collaborator', { first_name: '' });

    const res = await agent().post(`${API}/auth/register`).send(body);

    expect(res.body.error.details).toContainEqual({ field: 'first_name', code: 'REQUIRED' });
  });

  it('Given a short password, When registering, Then the password is reported as too short', async () => {
    const body = registration('collaborator', { password: 'court' });

    const res = await agent().post(`${API}/auth/register`).send(body);

    expect(res.body.error.details).toContainEqual({ field: 'password', code: 'TOO_SHORT' });
  });

  it('Given a phone number without country code, When registering, Then its format is reported', async () => {
    const body = registration('collaborator', { phone_number: '97000000' });

    const res = await agent().post(`${API}/auth/register`).send(body);

    expect(res.body.error.details).toContainEqual({ field: 'phone_number', code: 'INVALID_FORMAT' });
  });
});
