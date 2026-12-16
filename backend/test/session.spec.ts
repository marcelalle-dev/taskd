import { JwtService } from '@nestjs/jwt';
import { agent, API, register, registration, sql, startApi, stopApi } from './support/api';

const jwt = new JwtService({ secret: process.env.JWT_SECRET });

describe('TECH-02 Session cookie', () => {
  beforeAll(startApi);
  afterAll(stopApi);
  afterEach(() => {
    process.env.COOKIE_SECURE = 'false';
  });

  it('Given no cookie, When reading the current user, Then the request is unauthenticated', async () => {
    const client = agent();

    const res = await client.get(`${API}/me`);

    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('Given a forged cookie, When reading the current user, Then the request is unauthenticated', async () => {
    const cookie = 'taskd_session=not-a-jwt';

    const res = await agent().get(`${API}/me`).set('Cookie', cookie);

    expect(res.status).toBe(401);
  });

  it('Given a signed token without a session id, When reading the current user, Then the request is unauthenticated', async () => {
    const token = await jwt.signAsync({ sub: '00000000-0000-0000-0000-000000000000' });

    const res = await agent().get(`${API}/me`).set('Cookie', `taskd_session=${token}`);

    expect(res.status).toBe(401);
  });

  it('Given other cookies around the session cookie, When reading the current user, Then the session is still found', async () => {
    const { cookie } = await register('delegator');

    const res = await agent().get(`${API}/me`).set('Cookie', `theme=dark; broken; ${cookie}`);

    expect(res.status).toBe(200);
  });

  it('Given a logged out session, When reusing its cookie, Then the request is unauthenticated', async () => {
    const { agent: client, cookie } = await register('delegator');
    await client.post(`${API}/auth/logout`);

    const res = await agent().get(`${API}/me`).set('Cookie', cookie);

    expect(res.status).toBe(401);
  });

  it('Given a logged in user, When logging out, Then the session cookie is cleared', async () => {
    const { agent: client } = await register('collaborator');

    const res = await client.post(`${API}/auth/logout`);

    expect(String(res.headers['set-cookie'])).toMatch(/taskd_session=;/);
  });

  it('Given a session of a suspended account, When reading the current user, Then the request is unauthenticated', async () => {
    const { agent: client, user } = await register('delegator');
    await sql('UPDATE identity.users SET is_suspended = true WHERE id = $1', [user.id]);

    const res = await client.get(`${API}/me`);

    expect(res.status).toBe(401);
  });

  it('Given HTTPS is announced, When registering, Then the session cookie is marked Secure', async () => {
    process.env.COOKIE_SECURE = 'true';

    const res = await agent().post(`${API}/auth/register`).send(registration('delegator'));

    expect(String(res.headers['set-cookie'])).toMatch(/; Secure/);
  });
});
