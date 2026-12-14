import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
  ValidationError,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import type { Response } from 'express';
import { ApiErrorDetail, ApiException } from './api-exception';

// Code par défaut selon le statut HTTP, quand l'exception n'en porte pas.
const CODE_BY_STATUS: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'FILE_TOO_LARGE',
  415: 'FILE_TYPE_NOT_ALLOWED',
  422: 'VALIDATION_ERROR',
  429: 'TOO_MANY_REQUESTS',
};

// Transforme TOUTE erreur en { error: { code, details?, correlation_id? } }.
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('API');

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const { status, code, details, headers } = this.describe(exception);

    const body: { error: { code: string; details?: ApiErrorDetail[]; correlation_id?: string } } = {
      error: { code },
    };
    if (details?.length) body.error.details = details;
    if (status >= 500) {
      // Référence à communiquer au support : on la retrouve dans les logs.
      body.error.correlation_id = randomUUID();
      this.logger.error(`[${body.error.correlation_id}] ${String(exception)}`, (exception as Error)?.stack);
    }
    for (const [name, value] of Object.entries(headers ?? {})) response.setHeader(name, value);
    response.status(status).json(body);
  }

  private describe(exception: unknown): {
    status: number;
    code: string;
    details?: ApiErrorDetail[];
    headers?: Record<string, string>;
  } {
    if (exception instanceof ApiException) {
      return {
        status: exception.getStatus(),
        code: exception.code,
        details: exception.details,
        headers: exception.headers,
      };
    }
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      return { status, code: CODE_BY_STATUS[status] ?? (status >= 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST') };
    }
    // Erreurs PostgreSQL les plus courantes : on évite un 500 pour une entrée invalide.
    const pgCode = (exception as { code?: string })?.code;
    if (pgCode === '23505') return { status: 409, code: 'CONFLICT' }; // unicité
    if (pgCode === '23514') return { status: 422, code: 'VALIDATION_ERROR' }; // CHECK
    if (pgCode === '22P02') return { status: 404, code: 'NOT_FOUND' }; // identifiant mal formé
    return { status: 500, code: 'INTERNAL_ERROR' };
  }
}

// Pour le ValidationPipe : 422 avec un détail par champ fautif.
// Les chemins imbriqués sont joints par des points (ex. "budget.min").
export function validationExceptionFactory(errors: ValidationError[]) {
  const details: ApiErrorDetail[] = [];
  const walk = (list: ValidationError[], prefix: string) => {
    for (const error of list) {
      const field = prefix ? `${prefix}.${error.property}` : error.property;
      const constraints = Object.keys(error.constraints ?? {});
      if (constraints.length) details.push({ field, code: fieldCode(constraints) });
      if (error.children?.length) walk(error.children, field);
    }
  };
  walk(errors, '');
  return new ApiException(422, 'VALIDATION_ERROR', details);
}

function fieldCode(constraints: string[]): string {
  if (constraints.includes('whitelistValidation')) return 'UNKNOWN_FIELD';
  if (constraints.some((c) => c === 'isNotEmpty' || c === 'isDefined')) return 'REQUIRED';
  if (constraints.some((c) => c === 'minLength' || c === 'arrayMinSize' || c === 'min')) return 'TOO_SHORT';
  if (constraints.some((c) => c === 'maxLength' || c === 'arrayMaxSize' || c === 'max')) return 'TOO_LONG';
  return 'INVALID_FORMAT';
}
