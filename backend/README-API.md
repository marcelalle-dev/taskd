# TaskD — API NestJS intégrées à la structure d'origine

Cette version conserve l'architecture du dépôt d'origine : NestJS, `DatabaseService`, `MigrationService`, PostgreSQL et les migrations SQL déjà présentes. Aucun dossier monolithique `taskd` et aucune migration SQL additionnelle ne sont ajoutés.

## Organisation

Chaque domaine suit le même découpage que `auth` : `*.controller.ts`, `*.service.ts`, `*.module.ts` et `dto/` lorsque nécessaire.

- `auth/` : inscription et connexion (fichiers d'origine conservés), stratégie JWT enregistrée comme provider.
- `roles/` : activation des rôles délégueur et collaborateur.
- `profile/` : consultation et modification du profil.
- `offers/` : création, consultation, modification et suppression logique des offres.
- `tasks/` : création, consultation, modification et suppression des tâches d'une offre.
- `applications/` : candidatures envoyées, reçues et décisions.
- `cv/` : CV et expériences.
- `skills/` : référentiel de compétences et rattachement au CV.
- `quizzes/` : création, consultation et soumission des quiz.

## Base de données — point important

Les migrations d'origine sont conservées sans modification. Dans ce modèle, `offer.applications` possède une clé primaire `(collaborator_id, offer_id)` : une candidature est donc liée à une **offre**, pas à une tâche. Les routes de candidature sont en conséquence `POST /api/v1/applications/offers/:offerId`, `GET /api/v1/applications/mine`, `GET /api/v1/applications/offers/:offerId` et `PATCH /api/v1/applications/offers/:offerId/:collaboratorId`. Il n'existe pas de colonne `task_id` dans cette table.

Les compétences disponibles sont celles déjà présentes dans `offer.skills`. Cette API ne crée pas de compétences d'administration.

## Démarrage

1. Copier `.env.example` vers `.env` et renseigner les identifiants PostgreSQL.
2. Créer la base définie par `DB_DATABASE`.
3. `npm ci`
4. `npm run build`
5. `npm run start:dev`

Les migrations SQL originales sont exécutées par `MigrationService` au démarrage.

## Routes principales

Toutes les routes protégées attendent `Authorization: Bearer <JWT>`.

- Auth : `POST /api/v1/auth/register`, `POST /api/v1/auth/login`
- Rôles : `POST /api/v1/roles/delegator/activate`, `POST /api/v1/roles/collaborator/activate`
- Profil : `GET/PATCH /api/v1/profile`
- Offres : `GET/POST /api/v1/offers`, `GET /api/v1/offers/mine`, `GET/PATCH/DELETE /api/v1/offers/:offerId`
- Tâches : `POST/GET /api/v1/offers/:offerId/tasks`, `GET/PATCH/DELETE /api/v1/tasks/:taskId`
- Candidatures : routes détaillées ci-dessus
- CV : `GET/PUT /api/v1/cv`
- Compétences : `GET /api/v1/skills`, `POST /api/v1/cv/skills`, `DELETE /api/v1/cv/skills/:skillId`
- Quiz : `POST/GET /api/v1/tasks/:taskId/quiz`, `POST /api/v1/quizzes/:quizId/attempts`

## Tests

`npm run build`
`npm test -- --runInBand`

La compilation ne remplace pas un test d'intégration contre une base PostgreSQL créée à partir des migrations d'origine.
