
import { Injectable, OnModuleInit } from '@nestjs/common';
import { readdir, readFile } from 'fs/promises';
import { join } from 'path';
import { DatabaseService } from './database.service';

@Injectable()
export class MigrationService implements OnModuleInit {
  private readonly migrationsDirectory = join(__dirname, 'migrations');

  constructor(
    private readonly databaseService: DatabaseService,
  ) {}

  async getMigrationFiles(): Promise<string[]> {
    const files = await readdir(this.migrationsDirectory);

    return files
      .filter((file) => file.endsWith('.sql'))
      .sort();
  }

  async readMigrationFile(filename: string): Promise<string> {
    const filePath = join(this.migrationsDirectory, filename);

    const content = await readFile(filePath, 'utf8');

    return content;
  }

  async createMigrationsTable(): Promise<void> {
    await this.databaseService.query(`
      CREATE TABLE IF NOT EXISTS public.schema_migrations (
        id BIGSERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL UNIQUE,
        executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
  }

  async getExecutedMigrations(): Promise<string[]> {
    const result = await this.databaseService.query(
      'SELECT name FROM public.schema_migrations ORDER BY id ASC',
    );

    return result.rows.map((row) => row.name);
  }

  async runMigrations(): Promise<void> {
    await this.createMigrationsTable();

    const migrationFiles = await this.getMigrationFiles();

    const executedMigrations = await this.getExecutedMigrations();

    for (const file of migrationFiles) {
      if (executedMigrations.includes(file)) {
        console.log(`Migration déjà exécutée : ${file}`);
        continue;
      }

      console.log(`Exécution de la migration : ${file}`);

      const sql = await this.readMigrationFile(file);

      await this.databaseService.transaction(async (client) => {
        await client.query(sql);

        await client.query(
          'INSERT INTO public.schema_migrations (name) VALUES ($1)',
          [file],
        );
      });

      console.log(`Migration exécutée avec succès : ${file}`);
    }

    console.log('Vérification des migrations terminée !');
  }

  async onModuleInit(): Promise<void> {
    await this.runMigrations();
  }
}
