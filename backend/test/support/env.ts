import { mkdtempSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

// Les tests du backend tournent contre une base PostgreSQL JETABLE, jamais contre
// une base utile : ils y écrivent réellement (comptes, offres, candidatures).
// CI : service postgres du workflow. Poste : voir le README.md à la racine du dépôt, section Tests.
const url = process.env.TEST_DATABASE_URL;
if (!url) {
  throw new Error('TEST_DATABASE_URL est absent : lancez une base PostgreSQL jetable (voir le README.md à la racine du dépôt, section Tests).');
}
process.env.DATABASE_URL = url;
process.env.JWT_SECRET = 'test-only-secret-not-used-anywhere-else';
process.env.UPLOAD_DIR = mkdtempSync(join(tmpdir(), 'taskd-uploads-'));
process.env.COOKIE_SECURE = 'false';
