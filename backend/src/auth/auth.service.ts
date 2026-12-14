
import {
  Injectable,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';

import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

import { DatabaseService } from '../database/database.service';

import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly jwtService: JwtService,
  ) {}

  // API d'inscription
  async register(registerDto: RegisterDto) {
    const {
      nom,
      prenom,
      telephone,
      email,
      profession,
      motDePasse,
      acceptCgu,
    } = registerDto;

    // 1. Normaliser l'adresse email
    const emailNormalise = email.trim().toLowerCase();

    // 2. Vérifier si l'email existe déjà
    const emailExists = await this.databaseService.query(
      'SELECT id FROM identity.users WHERE email = $1',
      [emailNormalise],
    );

    if (emailExists.rows.length > 0) {
      throw new ConflictException(
        'Cette adresse email est déjà utilisée.',
      );
    }

    // 3. Vérifier si le téléphone existe déjà
    const phoneExists = await this.databaseService.query(
      'SELECT id FROM identity.users WHERE phone_number = $1',
      [telephone],
    );

    if (phoneExists.rows.length > 0) {
      throw new ConflictException(
        'Ce numéro de téléphone est déjà utilisé.',
      );
    }

    // 4. Vérifier l'acceptation des conditions générales
    if (acceptCgu !== true) {
      throw new ConflictException(
        'Vous devez accepter les conditions générales.',
      );
    }

    // 5. Hasher le mot de passe
    const passwordHash = await bcrypt.hash(
      motDePasse,
      10,
    );

    // 6. Enregistrer le nouvel utilisateur
    try {
      const result = await this.databaseService.query(
        `INSERT INTO identity.users (
          last_name,
          first_name,
          phone_number,
          email,
          profession,
          password_hash,
          accept_cgu
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING
          id,
          last_name,
          first_name,
          phone_number,
          email,
          profession,
          created_at`,
        [
          nom,
          prenom,
          telephone,
          emailNormalise,
          profession,
          passwordHash,
          acceptCgu,
        ],
      );

      return {
        message: 'Compte créé avec succès.',
        utilisateur: result.rows[0],
      };
    } catch (error: any) {
      if (error.code === '23505') {
        throw new ConflictException(
          'Une information utilisée existe déjà.',
        );
      }

      throw error;
    }
  }

  // API de connexion
  async login(loginDto: LoginDto) {
    const { email, motDePasse } = loginDto;

    // 1. Normaliser l'adresse email
    const emailNormalise = email.trim().toLowerCase();

    // 2. Rechercher l'utilisateur dans PostgreSQL
    const result = await this.databaseService.query(
      `SELECT
        id,
        last_name,
        first_name,
        phone_number,
        email,
        profession,
        password_hash,
        is_suspended,
        created_at
      FROM identity.users
      WHERE email = $1`,
      [emailNormalise],
    );

    const user = result.rows[0];

    // 3. Vérifier si l'utilisateur existe
    if (!user) {
      throw new UnauthorizedException(
        'Email ou mot de passe incorrect.',
      );
    }

    // 4. Vérifier si le compte est suspendu
    if (user.is_suspended) {
      throw new UnauthorizedException(
        'Ce compte est suspendu.',
      );
    }

    // 5. Vérifier le mot de passe
    const passwordIsValid = await bcrypt.compare(
      motDePasse,
      user.password_hash,
    );

    if (!passwordIsValid) {
      throw new UnauthorizedException(
        'Email ou mot de passe incorrect.',
      );
    }

    // 6. Créer une tentative réussie et une session
    const session = await this.databaseService.transaction(
      async (client) => {
        // Enregistrer la tentative de connexion
        const loginAttempt = await client.query(
          `INSERT INTO identity.login_attempts (
            user_id
          )
          VALUES ($1)
          RETURNING id`,
          [user.id],
        );

        const loginAttemptId = loginAttempt.rows[0].id;

        // Créer la session de l'utilisateur
        const sessionResult = await client.query(
          `INSERT INTO identity.sessions (
            login_attempt_id
          )
          VALUES ($1)
          RETURNING id`,
          [loginAttemptId],
        );

        return sessionResult.rows[0];
      },
    );

    // 7. Générer le JWT
    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      sid: session.id,
    });

    // 8. Retirer les informations sensibles
    const {
      password_hash,
      is_suspended,
      ...userWithoutPassword
    } = user;

    // 9. Retourner les informations de connexion
    return {
      message: 'Connexion réussie.',
      accessToken,
      tokenType: 'Bearer',
      utilisateur: userWithoutPassword,
    };
  }
}
