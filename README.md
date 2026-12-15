# TaskD

Plateforme de délégation de tâches : un délégueur publie des offres, des collaborateurs y candidatent et passent un test.

| Dossier | Contenu | Lancement |
| --- | --- | --- |
| [`frontend/`](frontend/) | Site web Next.js (React + TypeScript) | `pnpm dev` → http://localhost:3000 |
| [`backend/`](backend/) | API NestJS + PostgreSQL, sous `/api/v1` | `pnpm start:dev` → http://localhost:8080 |

Le navigateur n'appelle que le site : `frontend/next.config.ts` redirige `/api/v1/*` vers
`TASKD_API_ORIGIN` (le backend). La session tient dans un cookie HttpOnly `taskd_session` posé par l'API.

## Lancer en local

```bash
# 1. API (PostgreSQL requis)
cd backend
cp .env.example .env        # renseigner DB_* et JWT_SECRET
pnpm install --frozen-lockfile
pnpm start:dev              # migrations SQL exécutées au démarrage

# 2. Site (dans un autre terminal)
cd frontend
cp .env.example .env.local  # TASKD_API_ORIGIN=http://localhost:8080
pnpm install --frozen-lockfile
pnpm dev
```

Les deux dossiers utilisent **pnpm 10** (version fixée par `packageManager` dans chaque `package.json`)
et **Node 24** (`.nvmrc`). Sans pnpm installé : `corepack enable`, ou préfixer les commandes par `npx pnpm@10.34.10`.

Détails : [`backend/README-API.md`](backend/README-API.md) (routes, session, migration 006)
et [`frontend/README.md`](frontend/README.md).

## Tests

Chaque dossier a ses tests unitaires, lancés par la CI avec un seuil de couverture
(80 % des lignes, 75 % des branches, 80 % des fonctions) :

| Dossier | Outil | Commandes |
| --- | --- | --- |
| `frontend/` | Vitest + Testing Library (jsdom), API simulée par `test/fake-api.ts` | `pnpm test`, `pnpm test:coverage` |
| `backend/` | Jest + supertest, contre une **vraie** base PostgreSQL jetable | `pnpm test`, `pnpm test:coverage` |

Le backend écrit réellement en base pendant ses tests : donnez-lui une base vide qui ne sert qu'à ça,
jamais celle du développement. Par exemple avec Docker :

```powershell
docker run --rm -d --name taskd-test-db -e POSTGRES_USER=taskd -e POSTGRES_PASSWORD=test -e POSTGRES_DB=taskd_test -p 54329:5432 postgres:16.4-alpine
$env:TEST_DATABASE_URL = "postgresql://taskd:test@localhost:54329/taskd_test"
cd backend; pnpm test:coverage
```

Conventions vérifiées par `bash deploy/deploy.sh check` (dans chaque dossier) :

- le `describe` de premier niveau commence par l'identifiant de la user story (`US-13`, `TECH-02`…) ;
- chaque titre suit « Given …, When …, Then … » ;
- un seul `expect` par test, corps en trois blocs séparés par une ligne vide ;
- ni `.only`, ni `.skip`, ni `.todo`.

## Intégration et déploiement continus

Le workflow [`.github/workflows/pipeline.yml`](.github/workflows/pipeline.yml) traite `frontend/` et `backend/`
séparément (matrice) :

1. **check** (pull request et push sur `develop` ou `main`) : installation, lint, typecheck, conventions,
   tests avec couverture, build, puis construction de l'image Docker (sans la publier).
2. **deploy** (push seulement, si check est vert) : l'image est envoyée par SSH au serveur, qui la lance
   avec `deploy/compose.yml`, puis un appel HTTP vérifie la santé (`/api/v1/health` pour l'API, `/api/health` pour le site).
   Le backend part en premier.

| Branche | Environnement | Site | API |
| --- | --- | --- | --- |
| `develop` | dev | port 3028 | port 3029 |
| `main` | prod | port 3030 | port 3031 |

Les ports et le nom du groupe (`groupe-6`) sont dans `frontend/deploy/deploy.env` et `backend/deploy/deploy.env`.

Accès au serveur : compte `ubuntu` sur 45.93.21.59 (partagé entre les groupes, géré par le prof), avec la clé
du groupe approuvée par le prof. Docker et Docker Compose y sont déjà installés ; le pipeline crée lui-même
`~/groupe-6/frontend/<env>` et `~/groupe-6/backend/<env>` (dossier d'équipe `~/groupe-6/{frontend,backend,database}`).

Secrets GitHub du dépôt :

| Secret | Contenu |
| --- | --- |
| `SSH_HOST` | `45.93.21.59` |
| `SSH_USER` | `ubuntu` |
| `SSH_PRIVATE_KEY` | la clé privée approuvée par le prof, fichier entier (lignes BEGIN et END comprises) |
| `SSH_PASSPHRASE` | la phrase de passe de cette clé |
| `JWT_SECRET_DEV`, `JWT_SECRET_PROD` | secrets de signature des sessions (aléatoires) |
| `DB_PASSWORD_DEV`, `DB_PASSWORD_PROD` | mots de passe PostgreSQL (lettres, chiffres, `-` ou `_`) |

Pour les renseigner depuis PowerShell (la phrase est demandée sans s'afficher), puis tester la clé :

```powershell
Get-Content -Raw $HOME\.ssh\id_ed25519 | gh secret set SSH_PRIVATE_KEY --repo marcelalle-dev/taskd
gh secret set SSH_PASSPHRASE --repo marcelalle-dev/taskd
ssh -i $HOME\.ssh\id_ed25519 ubuntu@45.93.21.59 "whoami"
```

La dernière commande doit afficher `ubuntu`.

Après un changement de secret, relancer le dernier run : onglet **Actions**, **Re-run all jobs**.

### Écarts assumés par rapport au guide

- **Clé avec phrase de passe** : le guide (étape 3) veut une clé sans phrase, car la pipeline tourne en `BatchMode`.
  L'équipe garde la phrase de sa clé ; le job `deploy` la lit dans le secret `SSH_PASSPHRASE` et la retire
  seulement sur la copie temporaire de la machine GitHub.
- **Ports 3028 à 3031** : attribués à groupe-6 par le registre commun, hors de la plage 3000-3015 du guide ;
  la vérification des ports de `deploy/deploy.sh` accepte donc 3000 à 3099.
- **Un seul dépôt** (`frontend/` et `backend/`) : un job `check` et un job `deploy` par composant (guide, chap. 17).
- **Migrations** : appliquées par l'API à son démarrage (`MIGRATE_CMD` vide) ; un échec rend le conteneur
  `unhealthy` et déclenche le retour à l'image précédente.
- **Protection de `main`** : les rulesets d'un dépôt privé demandent GitHub Pro (ou Team) ; à activer dès que possible
  (PR obligatoire, seul `check` requis, 0 approbation).
