# TaskD

Plateforme de délégation de tâches : un délégueur publie des offres, des collaborateurs y candidatent et passent un test.

| Dossier | Contenu | Lancement |
| --- | --- | --- |
| [`frontend/`](frontend/) | Site web Next.js (React + TypeScript) | `npm run dev` → http://localhost:3000 |
| [`backend/`](backend/) | API NestJS + PostgreSQL, sous `/api/v1` | `npm run start:dev` → http://localhost:8080 |

Le navigateur n'appelle que le site : `frontend/next.config.ts` redirige `/api/v1/*` vers
`TASKD_API_ORIGIN` (le backend). La session tient dans un cookie HttpOnly `taskd_session` posé par l'API.

## Lancer en local

```bash
# 1. API (PostgreSQL requis)
cd backend
cp .env.example .env        # renseigner DB_* et JWT_SECRET
npm ci
npm run start:dev           # migrations SQL exécutées au démarrage

# 2. Site (dans un autre terminal)
cd frontend
cp .env.example .env.local  # TASKD_API_ORIGIN=http://localhost:8080
npm ci
npm run dev
```

Détails : [`backend/README-API.md`](backend/README-API.md) (routes, session, migration 006)
et [`frontend/README.md`](frontend/README.md).
