import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { ApiException } from '../common/api-exception';
import type { Role, SessionUser } from '../common/session';
import { DatabaseService } from '../database/database.service';
import { LoginDto, RegisterDto } from './auth.dto';
import { lockoutSeconds } from './lockout';
import { ApiUser, loadUser } from './users';

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DatabaseService,
    private readonly jwt: JwtService,
  ) {}

  // Inscription : crée le compte, le rôle choisi, puis ouvre directement une session.
  async register(dto: RegisterDto): Promise<{ user: ApiUser; token: string }> {
    const email = dto.email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(dto.password, 12);

    const userId: string = await this.db.transaction(async (client) => {
      const taken = await client.query(
        `SELECT email = $1 AS same_email FROM identity.users WHERE email = $1 OR phone_number = $2`,
        [email, dto.phone_number],
      );
      if (taken.rows.some((row) => row.same_email)) throw new ApiException(409, 'EMAIL_ALREADY_USED');
      if (taken.rows.length) throw new ApiException(409, 'PHONE_ALREADY_USED', [{ field: 'phone_number', code: 'ALREADY_USED' }]);

      const created = await client.query(
        `INSERT INTO identity.users (last_name, first_name, phone_number, email, profession, password_hash, accept_cgu)
         VALUES ($1, $2, $3, $4, $5, $6, true)
         RETURNING id`,
        [dto.last_name.trim(), dto.first_name.trim(), dto.phone_number, email, dto.profession.trim(), passwordHash],
      );
      const id = created.rows[0].id as string;
      const roleTable = dto.role === 'delegator' ? 'identity.delegators' : 'identity.collaborators';
      await client.query(`INSERT INTO ${roleTable} (user_id) VALUES ($1)`, [id]);
      return id;
    });

    const token = await this.openSession(userId);
    return { user: (await loadUser(this.db, userId))!, token };
  }

  // Connexion par email, téléphone ou nom d'utilisateur.
  async login(dto: LoginDto): Promise<{ user: ApiUser; token: string }> {
    const identifier = dto.identifier.trim();
    const found = await this.db.query(
      `SELECT id, password_hash, is_suspended
         FROM identity.users
        WHERE email = lower($1) OR phone_number = replace($1, ' ', '') OR username = $1
        LIMIT 1`,
      [identifier],
    );
    const account = found.rows[0];
    // Même réponse qu'un mauvais mot de passe : on ne révèle pas si le compte existe.
    if (!account) throw new ApiException(401, 'INVALID_CREDENTIALS');

    const wait = lockoutSeconds(await this.recentFailures(account.id), new Date());
    if (wait !== null && wait > 0) {
      throw new ApiException(429, 'ACCOUNT_LOCKED', undefined, { 'Retry-After': String(Math.ceil(wait)) });
    }

    const passwordOk = await bcrypt.compare(dto.password, account.password_hash);
    if (!passwordOk) {
      // Tentative sans session = échec (RG-07).
      await this.db.query(`INSERT INTO identity.login_attempts (user_id) VALUES ($1)`, [account.id]);
      throw new ApiException(401, 'INVALID_CREDENTIALS');
    }
    if (account.is_suspended) throw new ApiException(403, 'ACCOUNT_SUSPENDED');

    const token = await this.openSession(account.id);
    return { user: (await loadUser(this.db, account.id))!, token };
  }

  async logout(user: SessionUser) {
    await this.db.query(
      `UPDATE identity.sessions SET invalidated_at = now() WHERE id = $1 AND invalidated_at IS NULL`,
      [user.sessionId],
    );
  }

  // Le rôle actif n'est pas stocké : on vérifie seulement que le compte le possède.
  setActiveRole(user: SessionUser, role: Role) {
    if (!user.roles.includes(role)) throw new ApiException(403, 'ROLE_NOT_OWNED');
    return { activeRole: role };
  }

  async me(user: SessionUser): Promise<ApiUser> {
    const found = await loadUser(this.db, user.id);
    if (!found) throw new ApiException(401, 'UNAUTHENTICATED');
    return found;
  }

  // Tentative réussie + session, puis JWT { sub, sid } pour le cookie.
  private async openSession(userId: string): Promise<string> {
    const sessionId: string = await this.db.transaction(async (client) => {
      const attempt = await client.query(
        `INSERT INTO identity.login_attempts (user_id) VALUES ($1) RETURNING id`,
        [userId],
      );
      const session = await client.query(
        `INSERT INTO identity.sessions (login_attempt_id) VALUES ($1) RETURNING id`,
        [attempt.rows[0].id],
      );
      return session.rows[0].id;
    });
    return this.jwt.signAsync({ sub: userId, sid: sessionId });
  }

  // Échecs (tentatives sans session) depuis la dernière réussite, sur 24 h au plus.
  private async recentFailures(userId: string): Promise<Date[]> {
    const result = await this.db.query(
      `SELECT la.attempted_at
         FROM identity.login_attempts la
         LEFT JOIN identity.sessions s ON s.login_attempt_id = la.id
        WHERE la.user_id = $1
          AND s.id IS NULL
          AND la.attempted_at > now() - interval '24 hours'
          AND la.attempted_at > COALESCE((
                SELECT max(ok.attempted_at)
                  FROM identity.login_attempts ok
                  JOIN identity.sessions os ON os.login_attempt_id = ok.id
                 WHERE ok.user_id = $1), '-infinity')
        ORDER BY la.attempted_at ASC`,
      [userId],
    );
    return result.rows.map((row) => new Date(row.attempted_at));
  }
}
