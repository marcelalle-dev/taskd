import { ConfigService } from '@nestjs/config';
import { DatabaseService } from './database.service';

function config(values: Record<string, string | number | undefined>) {
  return { get: (key: string) => values[key] } as unknown as ConfigService;
}

describe('TECH-04 DatabaseService configuration', () => {
  it('Given only DB_* variables, When creating the service, Then the pool uses them', () => {
    const settings = config({ DB_HOST: 'db.local', DB_PORT: 5433, DB_USERNAME: 'taskd', DB_DATABASE: 'taskd' });

    const service = new DatabaseService(settings);

    expect((service as unknown as { pool: { options: { host: string } } }).pool.options.host).toBe('db.local');
  });

  it('Given a DATABASE_URL, When creating the service, Then the pool uses the connection string', () => {
    const settings = config({ DATABASE_URL: 'postgresql://taskd:secret@db:5432/taskd' });

    const service = new DatabaseService(settings);

    expect((service as unknown as { pool: { options: { connectionString: string } } }).pool.options.connectionString).toBe('postgresql://taskd:secret@db:5432/taskd');
  });
});
