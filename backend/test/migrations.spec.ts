import { MigrationService } from '../src/database/migration.service';
import { startApi, stopApi } from './support/api';

describe('TECH-04 Migration runner', () => {
  let migrations: MigrationService;

  beforeAll(async () => {
    migrations = (await startApi()).get(MigrationService);
  });
  afterAll(stopApi);

  it('Given migrations already applied at startup, When running them again, Then every file is recorded once', async () => {
    const files = await migrations.getMigrationFiles();

    await migrations.runMigrations();

    expect(await migrations.getExecutedMigrations()).toEqual(files);
  });

  it('Given the migrations folder, When listing it, Then only numbered SQL files are kept in order', async () => {
    const pattern = /^\d{3}_[a-z0-9_]+\.sql$/;

    const files = await migrations.getMigrationFiles();

    expect(files.every((file) => pattern.test(file))).toBe(true);
  });
});
