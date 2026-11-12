# TaskD – frontend

Application web faite avec [Next.js](https://nextjs.org) (React + TypeScript).

## Lancer le projet

```bash
npm install
npm run dev
```

Puis ouvrir http://localhost:3000 dans le navigateur.

## Où se trouve quoi ?

```
src/
  app/                 Une page = un dossier avec un fichier page.tsx
    layout.tsx         Enveloppe commune à toutes les pages (police, <html>, <body>)
    globals.css        Couleurs et styles de base du site
    page.tsx           Page d'accueil "/" (redirige vers /login pour l'instant)
    login/page.tsx     Page "/login"
    register/page.tsx  Page "/register"
  components/          Morceaux d'interface réutilisables (Button, TextField, formulaires…)
  lib/                 Fonctions sans affichage (validation des formulaires…)
public/                Images servies telles quelles (ex. /illustrations/connexion.png)
```

Chaque composant a son fichier `.module.css` à côté : les classes CSS qu'il contient
ne s'appliquent qu'à ce composant.

## Commandes utiles

- `npm run dev` : serveur de développement (rechargement automatique)
- `npm run build` : vérifie et compile le site pour la production
- `npm run lint` : signale les erreurs courantes dans le code
