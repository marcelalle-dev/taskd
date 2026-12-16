import type { Config } from 'jest';
import { pathsToModuleNameMapper } from 'ts-jest';
import ts from 'typescript';

// Path aliases (e.g. the ones added by `nest g library`) live in tsconfig.json,
// so they are read from there instead of being duplicated here.
const { config: tsconfig } = ts.readConfigFile(
  './tsconfig.json',
  ts.sys.readFile,
);
const paths = tsconfig?.compilerOptions?.paths ?? {};

const config: Config = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  moduleNameMapper: pathsToModuleNameMapper(paths, { prefix: '<rootDir>/' }),
  // Base jetable (TEST_DATABASE_URL), secret JWT de test, dossier d'envoi temporaire.
  setupFiles: ['<rootDir>/test/support/env.ts'],
  // Les tests d'API partagent une seule base : un fichier à la fois.
  maxWorkers: 1,
  testTimeout: 30000,
  // Les journaux de migration et de connexion masqueraient les résultats.
  silent: true,
  collectCoverageFrom: [
    'src/**/*.(t|j)s',
    // Seule exclusion : le démarrage du serveur (listen). Ses réglages sont dans
    // app.setup.ts, couvert par les tests d'API qui l'utilisent.
    '!src/main.ts',
  ],
  coverageDirectory: './coverage',
  // Seuils du kit TaskD : ne jamais les baisser, ajouter des tests.
  coverageThreshold: {
    global: { lines: 80, branches: 75, functions: 80 },
  },
  testEnvironment: 'node',
};

export default config;
