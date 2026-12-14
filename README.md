# TaskD

Plateforme de délégation de tâches : un délégueur publie des offres, des collaborateurs y candidatent et passent un test.

| Dossier | Contenu | Lancement |
| --- | --- | --- |
| [`frontend/`](frontend/) | Site web Next.js (React + TypeScript) | `npm run dev` → http://localhost:3000 |
| [`backend/`](backend/) | API NestJS + PostgreSQL, sous `/api/v1` | `npm run start:dev` → http://localhost:8080 |

Le navigateur n'appelle que le site : `frontend/next.config.ts` redirige `/api/v1/*` vers
`TASKD_API_ORIGIN` (le backend). Voir le README de chaque dossier pour la configuration.
