# TaskD – frontend

Application web faite avec [Next.js](https://nextjs.org) (React + TypeScript).
Elle reprend les maquettes Figma du projet TaskD : déléguer des tâches à des prestataires.

## Lancer le projet

```bash
npm install
npm run dev
```

Puis ouvrir http://localhost:3000 dans le navigateur.

## Mode démo et backend

Sans configuration, le site fonctionne en **mode démo** : comptes, offres, tâches et
candidatures sont rangés dans le `localStorage` du navigateur. Tout est navigable sans serveur
(en démo, n'importe quel mot de passe est accepté et il n'est jamais enregistré).

Pour brancher le vrai backend, créer un fichier `.env.local` à la racine :

```
NEXT_PUBLIC_API_URL=https://api.exemple.com
```

Tous les appels passent par `src/lib/api.ts` : c'est le seul fichier à adapter
(les chemins `/auth/login`, `/offers`… y sont une proposition à aligner sur le backend).

## Les pages

| Adresse | Page | Maquette |
| --- | --- | --- |
| `/` | Accueil | Frame 449 |
| `/login` | Connexion | MacBook Pro - 22 |
| `/register` · `/register?role=client` | Inscription prestataire · client (+ fenêtre « Quiz test ») | MacBook Pro - 23 · 13 |
| `/tasks` | Chercher une tâche (postuler) | — |
| `/delegate` | Créer une offre : nom + budget | MacBook Pro - 8 |
| `/delegate/<offre>` | Assistant : Tâches → Pièces jointes → Compétences → Tests (+ « Félicitation ») | MacBook Pro - 6 |
| `/dashboard/offers` | Mes offres | — |
| `/dashboard/applicants` | Trouver un postulant | — |
| `/dashboard/applicants/<id>` | Profil postulant vu par le client (+ « Félicitation », « Quiz test ») | profil postulant |
| `/dashboard/tracking` · `/dashboard/history` | Suivi de tâches · Historiques | — |

Les pages `/delegate` et `/dashboard/...` demandent d'être connecté
(sinon : renvoi vers `/login`, puis retour à la page demandée).

## Où se trouve quoi ?

```
src/
  app/                    Une page = un dossier avec un fichier page.tsx
    layout.tsx            Enveloppe commune à toutes les pages (polices, <html>, <body>)
    globals.css           Couleurs et styles de base du site
    (site)/               Pages AVEC barre du haut et pied de page (le dossier n'apparaît pas dans l'URL)
      page.tsx            Accueil "/"
      tasks/  delegate/  dashboard/
    login/  register/     Pages SANS menu
    not-found.tsx         Page 404
  components/             Morceaux d'interface réutilisables
    delegate/             Création d'offre et assistant de tâche
    dashboard/            Espace connecté (offres, postulants, profil, suivi)
  lib/                    Fonctions sans affichage
    api.ts                Tous les échanges de données (démo ou backend)
    session.ts            Personne connectée (localStorage)
    useSession.ts         Hook React pour lire la session
    validation.ts         Règles des formulaires
    types.ts              Forme des données
public/                   Images servies telles quelles (logos, illustrations, photos)
```

Chaque composant a son fichier `.module.css` à côté : les classes CSS qu'il contient
ne s'appliquent qu'à ce composant.

## Commandes utiles

- `npm run dev` : serveur de développement (rechargement automatique)
- `npm run build` : vérifie et compile le site pour la production
- `npm run lint` : signale les erreurs courantes dans le code
