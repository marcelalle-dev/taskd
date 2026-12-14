import { agent, API, register, registration, startApi, stopApi } from './support/api';

describe('US-03 Register as a delegator', () => {
  beforeAll(startApi);
  afterAll(stopApi);

  it('Given valid delegator details, When registering, Then the account is created', async () => {
    const body = registration('delegator');

    const res = await agent().post(`${API}/auth/register`).send(body);

    expect(res.status).toBe(201);
  });

  it('Given valid delegator details, When registering, Then the account only has the delegator role', async () => {
    const body = registration('delegator');

    const res = await agent().post(`${API}/auth/register`).send(body);

    expect(res.body.roles).toEqual(['delegator']);
  });

  it('Given a new account, When registering, Then a HttpOnly session cookie is set', async () => {
    const body = registration('delegator');

    const res = await agent().post(`${API}/auth/register`).send(body);

    expect(String(res.headers['set-cookie'])).toMatch(/^taskd_session=.+HttpOnly/);
  });

  it('Given an email already used, When registering again, Then the email conflict is reported', async () => {
    const first = await register('delegator');

    const res = await agent().post(`${API}/auth/register`).send(registration('delegator', { email: first.email }));

    expect(res.body.error.code).toBe('EMAIL_ALREADY_USED');
  });

  it('Given a phone number already used, When registering again, Then the phone conflict is reported', async () => {
    const first = await register('delegator');

    const res = await agent().post(`${API}/auth/register`).send(registration('delegator', { phone_number: first.phone }));

    expect(res.body.error).toEqual({ code: 'PHONE_ALREADY_USED', details: [{ field: 'phone_number', code: 'ALREADY_USED' }] });
  });

  it('Given terms not accepted, When registering, Then a validation error is returned', async () => {
    const body = registration('delegator', { accept_cgu: false });

    const res = await agent().post(`${API}/auth/register`).send(body);

    expect(res.status).toBe(422);
  });

  it('Given an unknown field, When registering, Then the field is reported as unknown', async () => {
    const body = registration('delegator', { nickname: 'ada' });

    const res = await agent().post(`${API}/auth/register`).send(body);

    expect(res.body.error.details).toContainEqual({ field: 'nickname', code: 'UNKNOWN_FIELD' });
  });
});
