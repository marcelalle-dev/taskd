
import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { DatabaseService } from '../../database/database.service';

interface JwtPayload {
  sub: string;
  sid: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    private readonly databaseService: DatabaseService,
    configService: ConfigService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: JwtPayload) {
    // 1. Vérifier la présence des identifiants du JWT
    if (!payload.sub || !payload.sid) {
      throw new UnauthorizedException(
        'Jeton de connexion invalide.',
      );
    }

    // 2. Vérifier que la session existe et est toujours active
    const result = await this.databaseService.query(
      `SELECT
        u.id,
        u.last_name,
        u.first_name,
        u.email,
        u.profession,
        s.id AS session_id
      FROM identity.sessions s
      INNER JOIN identity.login_attempts la
        ON la.id = s.login_attempt_id
      INNER JOIN identity.users u
        ON u.id = la.user_id
      WHERE s.id = $1
        AND u.id = $2
        AND s.invalidated_at IS NULL
        AND s.last_activity_at > NOW() - INTERVAL '7 days'
        AND u.is_suspended = false`,
      [payload.sid, payload.sub],
    );

    const user = result.rows[0];

    if (!user) {
      throw new UnauthorizedException(
        'Votre session est expirée ou invalide.',
      );
    }

    // 3. Actualiser la dernière activité de la session
    const activityResult = await this.databaseService.query(
      `UPDATE identity.sessions
       SET last_activity_at = NOW()
       WHERE id = $1
         AND invalidated_at IS NULL
         AND last_activity_at > NOW() - INTERVAL '7 days'
       RETURNING id`,
      [payload.sid],
    );

    if (activityResult.rows.length === 0) {
      throw new UnauthorizedException(
        'Votre session n’est plus active.',
      );
    }

    // 4. Transmettre les informations de l'utilisateur au contrôleur
    return user;
  }
}
