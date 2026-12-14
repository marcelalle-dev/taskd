import { BadRequestException, HttpException, type ArgumentsHost } from '@nestjs/common';
import { ApiException } from './api-exception';
import { ApiExceptionFilter, validationExceptionFactory } from './api-exception.filter';

// Faux objet : seule la réponse HTTP est simulée, le filtre est testé pour de vrai.
function capture(exception: unknown) {
  const sent: { status?: number; body?: any; headers: Record<string, string> } = { headers: {} };
  const response = {
    setHeader: (name: string, value: string) => { sent.headers[name] = value; },
    status: (status: number) => { sent.status = status; return response; },
    json: (body: unknown) => { sent.body = body; },
  };
  const host = { switchToHttp: () => ({ getResponse: () => response }) } as unknown as ArgumentsHost;
  new ApiExceptionFilter().catch(exception, host);
  return sent;
}

describe('TECH-03 Error format', () => {
  it('Given an account lockout, When filtering it, Then the Retry-After header is sent', () => {
    const error = new ApiException(429, 'ACCOUNT_LOCKED', undefined, { 'Retry-After': '60' });

    const sent = capture(error);

    expect(sent.headers).toEqual({ 'Retry-After': '60' });
  });

  it('Given a framework bad request, When filtering it, Then the default code is used', () => {
    const error = new BadRequestException();

    const sent = capture(error);

    expect(sent.body).toEqual({ error: { code: 'BAD_REQUEST' } });
  });

  it('Given an unusual client status, When filtering it, Then it falls back to BAD_REQUEST', () => {
    const error = new HttpException('teapot', 418);

    const sent = capture(error);

    expect(sent.body.error.code).toBe('BAD_REQUEST');
  });

  it('Given an unusual server status, When filtering it, Then it is an internal error', () => {
    const error = new HttpException('down', 503);

    const sent = capture(error);

    expect(sent.body.error.code).toBe('INTERNAL_ERROR');
  });

  it('Given a unique violation from PostgreSQL, When filtering it, Then it is a conflict', () => {
    const error = Object.assign(new Error('duplicate'), { code: '23505' });

    const sent = capture(error);

    expect(sent.status).toBe(409);
  });

  it('Given a check violation from PostgreSQL, When filtering it, Then it is a validation error', () => {
    const error = Object.assign(new Error('check'), { code: '23514' });

    const sent = capture(error);

    expect(sent.status).toBe(422);
  });

  it('Given a malformed identifier from PostgreSQL, When filtering it, Then it is not found', () => {
    const error = Object.assign(new Error('uuid'), { code: '22P02' });

    const sent = capture(error);

    expect(sent.status).toBe(404);
  });

  it('Given an unexpected error, When filtering it, Then a correlation id is returned for support', () => {
    const error = new Error('boom');

    const sent = capture(error);

    expect(sent.body.error.correlation_id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('Given constraint names, When building the validation error, Then each field gets a stable code', () => {
    const errors = [
      { property: 'a', constraints: { isNotEmpty: '' } },
      { property: 'b', constraints: { maxLength: '' } },
      { property: 'c', constraints: { isEmail: '' } },
      { property: 'd', children: [{ property: 'e', constraints: { arrayMinSize: '' } }] },
    ];

    const error = validationExceptionFactory(errors as never);

    expect(error.details).toEqual([
      { field: 'a', code: 'REQUIRED' },
      { field: 'b', code: 'TOO_LONG' },
      { field: 'c', code: 'INVALID_FORMAT' },
      { field: 'd.e', code: 'TOO_SHORT' },
    ]);
  });
});
