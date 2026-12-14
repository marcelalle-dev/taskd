import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { CookieOptions, Request, Response } from 'express';
import { DatabaseService } from '../database/database.service';
import { ApiException } from './api-exception';

// ------------------------------------------------------------------
// La session tient dans le cookie HttpOnly `taskd_session` : un JWT
// { sub: id utilisateur, sid: id de session }. Le JavaScript du site ne
// peut pas le lire ; le navigateur l'envoie tout seul (même origine via
// le proxy de Next.js). La base reste l'autorité : une session
// invalidée (déconnexion) ou inactive depuis 7 jours est refusée,
// même si le JWT est encore valide.
// ------------------------------------------------------------------

export const SESSION_COOKIE = 'taskd_session';
export const SESSION_DAYS = 7;

export type Role = 'delegator' | 'collaborator';

export type SessionUser = {
  id: string;
  sessionId: string;
  roles: Role[];
};

export function cookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    // En HTTPS, mettre COOKIE_SECURE=true pour que le cookie ne parte jamais en clair.
    secure: process.env.COOKIE_SECURE === 'true',
    path: '/',
  };
}

export function setSessionCookie(res: Response, token: string) {
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions(), maxAge: SESSION_DAYS * 24 * 3600 * 1000 });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(SESSION_COOKIE, cookieOptions());
}

// Lecture du cookie sans dépendance supplémentaire (pas de cookie-parser).
function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    if (part.slice(0, index).trim() === name) return decodeURIComponent(part.slice(index + 1).trim());
  }
  return undefined;
}

// Route accessible sans être connecté.
export const PUBLIC_ROUTE = 'taskd:public';
export const Public = () => SetMetadata(PUBLIC_ROUTE, true);

// Récupère l'utilisateur connecté dans un contrôleur : @CurrentUser() user: SessionUser
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): SessionUser =>
    context.switchToHttp().getRequest<Request & { user: SessionUser }>().user,
);

// Garde globale : toutes les routes exigent une session, sauf @Public().
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly db: DatabaseService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(PUBLIC_ROUTE, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest<Request & { user?: SessionUser }>();
    const token = readCookie(req, SESSION_COOKIE);
    if (!token) throw new ApiException(401, 'UNAUTHENTICATED');

    let payload: { sub?: string; sid?: string };
    try {
      payload = await this.jwt.verifyAsync(token);
    } catch {
      throw new ApiException(401, 'UNAUTHENTICATED');
    }
    if (!payload.sub || !payload.sid) throw new ApiException(401, 'UNAUTHENTICATED');

    // Session active + compte non suspendu ; on prolonge l'activité au passage.
    const result = await this.db.query(
      `UPDATE identity.sessions s
          SET last_activity_at = now()
         FROM identity.login_attempts la
         JOIN identity.users u ON u.id = la.user_id
        WHERE s.id = $1
          AND la.id = s.login_attempt_id
          AND u.id = $2
          AND s.invalidated_at IS NULL
          AND s.last_activity_at > now() - make_interval(days => $3)
          AND u.is_suspended = false
      RETURNING u.id,
                EXISTS (SELECT 1 FROM identity.delegators d WHERE d.user_id = u.id) AS is_delegator,
                EXISTS (SELECT 1 FROM identity.collaborators c WHERE c.user_id = u.id) AS is_collaborator`,
      [payload.sid, payload.sub, SESSION_DAYS],
    );
    const row = result.rows[0];
    if (!row) throw new ApiException(401, 'UNAUTHENTICATED');

    const roles: Role[] = [];
    if (row.is_delegator) roles.push('delegator');
    if (row.is_collaborator) roles.push('collaborator');
    req.user = { id: row.id, sessionId: payload.sid, roles };
    return true;
  }
}

// Vérifie qu'un compte possède un rôle (403 ROLE_NOT_OWNED sinon).
export function requireRole(user: SessionUser, role: Role) {
  if (!user.roles.includes(role)) throw new ApiException(403, 'ROLE_NOT_OWNED');
}
