// Configuration de Next.js. Ce fichier est lu au démarrage (npm run dev / npm run build).
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dit à Next que la racine du projet est CE dossier.
  // Sans ça, Next remonte jusqu'à un package-lock.json trouvé plus haut
  // (dans le dossier personnel) et affiche un avertissement.
  turbopack: {
    root: process.cwd(), // process.cwd() = le dossier depuis lequel la commande est lancée
  },
};

export default nextConfig;
