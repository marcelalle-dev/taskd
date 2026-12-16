
import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { Pool, PoolClient } from 'pg';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private pool: Pool;

  constructor(private configService: ConfigService) {
    // En déploiement, le pipeline fournit DATABASE_URL ; en local, les variables DB_*.
    const url = this.configService.get<string>('DATABASE_URL');
    this.pool = url ? new Pool({ connectionString: url }) : new Pool({
      host: this.configService.get<string>('DB_HOST'),
      port: this.configService.get<number>('DB_PORT'),
      user: this.configService.get<string>('DB_USERNAME'),
      password: this.configService.get<string>('DB_PASSWORD'),
      database: this.configService.get<string>('DB_DATABASE'),
    });
  }

  // Vérifier la connexion à PostgreSQL au démarrage
  async onModuleInit() {
    await this.pool.query('SELECT NOW()');
    console.log('Connexion PostgreSQL réussie !');
  }

  // Fermer les connexions PostgreSQL à l'arrêt de NestJS
  async onModuleDestroy() {
    await this.pool.end();
  }

  // Exécuter une requête SQL classique
  query(sql: string, params?: any[]) {
    return this.pool.query(sql, params);
  }

  // Exécuter plusieurs requêtes dans une transaction
  async transaction(
    callback: (client: PoolClient) => Promise<any>,
  ) {
    const client = await this.pool.connect();

    try {
      await client.query('BEGIN');

      const result = await callback(client);

      await client.query('COMMIT');

      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}
