# TaskD — API NestJS (contrat OpenAPI du frontend)

L'API suit le contrat OpenAPI utilisé par `frontend/` (`frontend/src/lib/api.ts` et `types.ts`) :
mêmes routes, mêmes noms de champs (snake_case), mêmes codes d'erreur.
L'architecture d'origine est conservée : NestJS, `DatabaseService` (requêtes SQL avec `pg`),
`MigrationService` et les migrations SQL 001 à 005, inchangées.

## Démarrage

1. Copier `.env.example` vers `.env` et renseigner PostgreSQL et `JWT_SECRET`.
2. Créer la base définie par `DB_DATABASE`.
3. `npm ci`
4. `npm run start:dev` → http://localhost:8080/api/v1 (les migrations s'exécutent au démarrage)

Côté frontend, `TASKD_API_ORIGIN=http://localhost:8080` dans `frontend/.env.local`.

## Session : cookie HttpOnly

- `POST /auth/register` et `POST /auth/login` posent le cookie **`taskd_session`** (HttpOnly,
  SameSite=Lax, 7 jours). Il contient un JWT `{ sub, sid }`. Le navigateur l'envoie tout seul,
  et le JavaScript du site ne peut pas le lire.
- Une garde globale (`common/session.ts`) protège toutes les routes, sauf celles marquées `@Public()`.
  La base reste l'autorité : une session déconnectée, ou inactive depuis 7 jours, est refusée.
- Il n'y a plus d'en-tête `Authorization: Bearer`.
- En HTTPS, mettre `COOKIE_SECURE=true`.

## Erreurs

Toute erreur a la forme `{ "error": { "code": "...", "details": [{ "field", "code" }] } }`.
L'API ne renvoie jamais de phrase : c'est le frontend qui traduit le code (`lib/errors.ts`).
Validation : 422 `VALIDATION_ERROR`. Les erreurs 5xx ajoutent un `correlation_id`, que l'on retrouve dans les logs.

## Routes (toutes sous `/api/v1`)

| Domaine | Routes |
| --- | --- |
| Santé | `GET /health` (public) |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `PATCH /auth/active-role`, `GET /me` |
| Profil | `GET/POST /me/job-profiles`, `DELETE /me/job-profiles/{id}`, `GET/PUT /me/cv`, `GET /collaborators/{id}/profile?task_id=` |
| Compétences | `GET /skills?q=` |
| Offres | `GET /me/offers?q=&status=&page=&page_size=`, `POST /offers`, `GET/PATCH /offers/{id}`, `POST /offers/{id}/publish` |
| Tâches | `POST /offers/{id}/tasks`, `GET/PATCH /tasks/{id}`, `POST /tasks/{id}/publish` |
| Pièces jointes | `POST /tasks/{id}/attachments` (multipart, champ `file`), `DELETE /tasks/{id}/attachments/{aid}`, `GET /attachments/{id}/download-url` (lien signé valable 15 min) |
| Tâches ouvertes | `GET /open-tasks?q=&skill_ids=a,b&page=`, `GET /open-tasks/{id}` |
| Quiz | `GET/PUT /tasks/{id}/quiz`, `GET /me/quiz-attempts`, `GET /quiz-attempts/{id}/current-question`, `POST /quiz-attempts/{id}/answers` |
| Candidatures | `POST/GET /tasks/{id}/applications`, `DELETE /applications/{id}`, `POST /applications/{id}/accept · reject · retest · respond` |

## Base de données : migration 006

`006_contract_api.sql` ne fait **qu'ajouter**, sans modifier les migrations 001 à 005 :

- `offer.task_applications` : une candidature à une **tâche**, avec son propre identifiant.
  `offer.applications` (003), qui est liée à l'offre, n'est pas utilisée par le contrat.
- `offer.offers.published_at` : brouillon ou publiée. Le statut affiché
  (`draft · pending · in_progress · completed`) est calculé à partir des tâches.
- `offer.questions.position` : l'ordre des questions d'un quiz.
- `offer.quiz_attempts.opened_at` : le chrono démarre à l'ouverture du test, pas à la candidature.
- Un référentiel de compétences de départ (16 compétences).

Correspondances base ↔ contrat (`common/mappers.ts`) : niveau `confirmed` ↔ `advanced` ;
statuts de tâche `selecting` → `published`, `validated`/`closed` → `completed`.

## Tests

- `npm test` : tests unitaires (chrono du quiz, correspondances).
- `npm run build` puis `npm run lint`.
