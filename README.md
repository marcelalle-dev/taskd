# TaskD

Plateforme web de délégation de tâches : un délégueur publie des offres découpées en tâches, des collaborateurs y candidatent, passent un test chronométré, puis le délégueur accepte, refuse ou redemande un test.

Projet d'équipe (groupe 6) réalisé en formation du 12 novembre au 16 décembre 2026.
Mon rôle (Marcel ALLE) : DevOps : pipeline GitHub Actions, images Docker, déploiement des environnements dev et prod avec contrôle de santé et retour arrière, et une large part du code de l'application.

## Le problème

Confier une petite mission à quelqu'un qu'on ne connaît pas oblige à trier des candidatures à la main. TaskD fait passer un test lié à la tâche avant que le délégueur n'examine les profils.

## Fonctionnalités

- Inscription et connexion avec deux rôles (collaborateur, délégueur) et changement de rôle actif.
- Profils métier, CV et compétences.
- Offres et tâches en brouillon puis publiées, avec pièces jointes téléchargeables par lien signé valable 15 minutes.
- Recherche de tâches ouvertes par mot-clé et par compétence, avec pagination.
- Quiz par tâche, une question à la fois, avec minuterie côté serveur.
- Candidatures : acceptation, refus, nouveau test, réponse du candidat.
- Tableau de bord du délégueur : offres, candidats, suivi et historique.

## Architecture

```
Navigateur ──▶ frontend/ (Next.js) ── /api/v1/* ──▶ backend/ (NestJS) ──▶ PostgreSQL
                 réécriture même origine            cookie HttpOnly taskd_session
```

Le navigateur n'appelle que le site : `frontend/next.config.ts` redirige `/api/v1/*` vers l'API. Le site et l'API sont donc vus comme la même origine, sans CORS à ouvrir.

| Dossier | Contenu |
| --- | --- |
| `frontend/` | Next.js 16, React 19, TypeScript ; tests Vitest et Testing Library |
| `backend/` | NestJS, TypeORM, PostgreSQL, Passport JWT ; tests Jest et supertest |
| `backend/src/database/migrations/` | 6 migrations SQL appliquées au démarrage de l'API |
| `.github/workflows/pipeline.yml` | Contrôle, construction Docker et déploiement, par composant |

Routes de l'API : [backend/README-API.md](backend/README-API.md).

## Lancer en local

Prérequis : Node 24 (`.nvmrc` de chaque dossier), pnpm 10 (`corepack enable`), PostgreSQL.

```bash
# 1. API
cd backend
cp .env.example .env        # renseigner DB_* et JWT_SECRET
pnpm install --frozen-lockfile
pnpm start:dev              # http://localhost:8080, migrations au démarrage

# 2. Site, dans un autre terminal
cd frontend
cp .env.example .env.local  # TASKD_API_ORIGIN=http://localhost:8080
pnpm install --frozen-lockfile
pnpm dev                    # http://localhost:3000
```

## Tests

La CI exige 80 % des lignes, 75 % des branches et 80 % des fonctions couvertes, dans chaque dossier.

| Dossier | Outil | Commande |
| --- | --- | --- |
| `frontend/` | Vitest + Testing Library, API simulée | `pnpm test:coverage` |
| `backend/` | Jest + supertest, contre une vraie base PostgreSQL jetable | `pnpm test:coverage` |

Les tests du backend écrivent en base : donne-leur une base vide dédiée, jamais celle du développement.

```bash
docker run --rm -d --name taskd-test-db -e POSTGRES_USER=taskd -e POSTGRES_PASSWORD=test -e POSTGRES_DB=taskd_test -p 54329:5432 postgres:16.4-alpine
TEST_DATABASE_URL=postgresql://taskd:test@localhost:54329/taskd_test pnpm --dir backend test:coverage
```

Conventions vérifiées par `bash deploy/deploy.sh check`, dans chaque dossier : chaque `describe` commence par l'identifiant de la user story (`US-13`, `TECH-02`), chaque test suit « Given, When, Then » avec un seul `expect`, et ni `.only` ni `.skip`.

## Intégration et déploiement continus

1. **check**, sur chaque pull request et chaque push vers `develop` ou `main` : installation, lint, vérification des types, conventions, tests avec couverture, build et image Docker.
2. **deploy**, sur push seulement et si `check` est vert : l'image part par SSH sur le serveur de la formation, démarre avec le `deploy/compose.yml` du dossier, puis un appel à `/api/v1/health` ou `/api/health` vérifie qu'elle répond. En cas d'échec, l'image précédente est relancée.

`develop` déploie l'environnement de développement, `main` la production. Les accès au serveur et les secrets de base de données et de session sont stockés dans les secrets GitHub du dépôt, jamais dans le code.

## Sécurité

- Mots de passe hachés avec bcrypt (coût 12).
- Session dans un cookie HttpOnly, SameSite=Lax, contenant un JWT ; aucun jeton dans le `localStorage`.
- Erreurs de l'API renvoyées sous forme de codes, traduites en français par le frontend.
- Pièces jointes servies par liens signés à durée limitée.
- Non fait : le blocage temporaire après plusieurs échecs de connexion est prévu (`backend/src/auth/lockout.ts`) mais pas encore implémenté.

## Licence

Code publié à titre de démonstration d'un projet d'équipe. Aucune licence ouverte n'a été choisie : toute réutilisation demande l'accord de l'équipe.

---

### Summary in English

TaskD is a task-delegation web platform built by a student team: delegators publish offers split into tasks, collaborators apply and take a timed task-specific quiz, and the delegator accepts, rejects or asks for a retest. Stack: Next.js 16 and React 19 front end, NestJS and PostgreSQL API, same-origin proxy with an HttpOnly session cookie, bcrypt password hashing. CI enforces 80% coverage on both parts, builds Docker images and deploys `develop` and `main` to separate environments with a health check and automatic rollback. My role: DevOps (CI/CD pipeline, Docker images, deployments) and a large share of the application code.
