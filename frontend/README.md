# TaskD – frontend

Application web faite avec [Next.js](https://nextjs.org) (React + TypeScript).
Elle reprend les maquettes Figma du projet TaskD : déléguer des tâches à des collaborateurs.

Le frontend suit le contrat OpenAPI `taskd-api-contract.openapi.yaml` (domaines Identity & Offer),
qui fait foi pour les routes, les champs, les rôles et les codes d'erreur.

## Lancer le projet

Prérequis : Node.js 20+ et l'API démarrée (dossier [`../backend`](../backend/), port 8080).

```bash
pnpm install
cp .env.example .env.local   # puis vérifier TASKD_API_ORIGIN
pnpm dev
```

Puis ouvrir http://localhost:3000.

## Connexion à l'API

- Le navigateur appelle **`/api/v1/...` sur l'origine du site**. `next.config.ts` redirige ces
  appels (rewrite) vers `TASKD_API_ORIGIN` (ex. `http://localhost:8080`). Le site et l'API
  sont donc vus comme la même origine : pas de CORS à ouvrir, et le cookie de session
  fonctionne sans `SameSite=None`.
- L'authentification repose **uniquement** sur le cookie HttpOnly `taskd_session`, posé par
  l'API. Toutes les requêtes partent avec `credentials: "include"`. Aucun jeton n'est lu,
  stocké (ni localStorage, ni sessionStorage) ou envoyé en en-tête `Authorization`.
- Au chargement, `GET /me` indique qui est connecté (401 = visiteur).
- Les erreurs de l'API (`{ error: { code, details } }`) sont traduites en français dans
  `src/lib/errors.ts`. L'API ne renvoie jamais de phrase.
- `TASKD_API_ORIGIN` est lue au démarrage de `pnpm dev` et **au moment de `pnpm build`**
  pour la production (les rewrites sont figés dans le build).
- Variante sans proxy : `NEXT_PUBLIC_API_BASE_URL=http://localhost:8080/api/v1`. La passerelle
  doit alors autoriser CORS avec credentials pour `http://localhost:3000`.

## Les pages

| Adresse | Page | Routes de l'API |
| --- | --- | --- |
| `/` | Accueil | — |
| `/login` | Connexion | `POST /auth/login` |
| `/register` · `/register?role=delegator` | Inscription collaborateur · délégueur | `POST /auth/register` |
| `/tasks` | Chercher une tâche (connecté) | `GET /open-tasks`, `GET /skills` |
| `/tasks/<tâche>` | Détail + candidature | `GET /open-tasks/{id}`, `POST /tasks/{id}/applications`, `GET /attachments/{id}/download-url` |
| `/quiz/<tentative>` | Passage du test | `GET /quiz-attempts/{id}/current-question`, `POST /quiz-attempts/{id}/answers` |
| `/profile` | Profils métier et CV | `/me/job-profiles`, `GET/PUT /me/cv` |
| `/dashboard/tests` | Mes tests | `GET /me/quiz-attempts` |
| `/delegate` | Créer une offre | `POST /offers` |
| `/delegate/<offre>[?task=<id>]` | Assistant de tâche (reprise d'un brouillon) | `POST /offers/{id}/tasks`, `PATCH /tasks/{id}`, pièces jointes, `PUT /tasks/{id}/quiz`, `POST /tasks/{id}/publish` |
| `/dashboard/offers` | Mes offres | `GET /me/offers` |
| `/dashboard/offers/<offre>` | Détail d'une offre | `GET /offers/{id}`, `POST /offers/{id}/publish`, `PATCH /tasks/{id}` (clôture) |
| `/dashboard/tasks/<tâche>/applicants` | Candidats d'une tâche | `GET /tasks/{id}/applications` |
| `/dashboard/tasks/<tâche>/applicants/<utilisateur>` | Profil d'un candidat | `GET /collaborators/{id}/profile`, `accept` / `reject` / `retest` |
| `/dashboard/tracking` · `/dashboard/history` | Suivi · Historiques (délégueur) | `GET /me/offers` + `GET /offers/{id}` |

## Où se trouve quoi ?

```
src/
  app/                    Une page = un dossier avec un fichier page.tsx
  components/             Morceaux d'interface réutilisables
    delegate/             Création d'offre et assistant de tâche
    dashboard/            Espace connecté (offres, candidats, suivi, tests)
  lib/
    api.ts                Toutes les routes du contrat (fetch, cookie de session)
    errors.ts             Codes d'erreur de l'API -> messages français
    session.ts            Personne connectée (en mémoire, rechargée par GET /me)
    useSession.ts         Hook React pour lire la session
    validation.ts         Règles des formulaires (mêmes que le contrat)
    types.ts              Types du contrat (champs en snake_case, comme le JSON)
```

## Commandes utiles

- `pnpm dev` : serveur de développement
- `pnpm build` : vérifie (TypeScript) et compile pour la production
- `pnpm lint` : signale les erreurs courantes dans le code
- `pnpm typecheck` : vérifie les types sans compiler
- `pnpm test` / `pnpm test:coverage` : tests unitaires (voir le README à la racine, section Tests)
