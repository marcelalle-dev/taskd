import { agent, API, PASSWORD, register, sql, startApi, stopApi } from './support/api';

describe('US-05 Log in', () => {
  beforeAll(startApi);
  afterAll(stopApi);

  it('Given a registered account, When logging in with its email in capitals, Then the login succeeds', async () => {
    const { email } = await register('delegator');

    const res = await agent().post(`${API}/auth/login`).send({ identifier: email.toUpperCase(), password: PASSWORD });

    expect(res.status).toBe(200);
  });

  it('Given a registered account, When logging in with its phone number, Then the user is returned', async () => {
    const { phone, user } = await register('collaborator');

    const res = await agent().post(`${API}/auth/login`).send({ identifier: phone, password: PASSWORD });

    expect(res.body.id).toBe(user.id);
  });

  it('Given a wrong password, When logging in, Then the credentials are refused', async () => {
    const { email } = await register('delegator');

    const res = await agent().post(`${API}/auth/login`).send({ identifier: email, password: 'mauvais-mot' });

    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('Given an unknown identifier, When logging in, Then the same refusal as a wrong password is returned', async () => {
    const identifier = 'personne@example.com';

    const res = await agent().post(`${API}/auth/login`).send({ identifier, password: PASSWORD });

    expect(res.status).toBe(401);
  });

  it('Given a suspended account, When logging in with the right password, Then access is forbidden', async () => {
    const { email, user } = await register('delegator');
    await sql('UPDATE identity.users SET is_suspended = true WHERE id = $1', [user.id]);

    const res = await agent().post(`${API}/auth/login`).send({ identifier: email, password: PASSWORD });

    expect(res.body.error.code).toBe('ACCOUNT_SUSPENDED');
  });

  it('Given a logged in delegator, When reading the current user, Then the account is returned', async () => {
    const { agent: client, user } = await register('delegator');

    const res = await client.get(`${API}/me`);

    expect(res.body.id).toBe(user.id);
  });

  it('Given a delegator, When switching to the collaborator role, Then the role is refused', async () => {
    const { agent: client } = await register('delegator');

    const res = await client.patch(`${API}/auth/active-role`).send({ activeRole: 'collaborator' });

    expect(res.body.error.code).toBe('ROLE_NOT_OWNED');
  });

  it('Given a collaborator, When switching to the collaborator role, Then the active role is confirmed', async () => {
    const { agent: client } = await register('collaborator');

    const res = await client.patch(`${API}/auth/active-role`).send({ activeRole: 'collaborator' });

    expect(res.body).toEqual({ activeRole: 'collaborator' });
  });
});
