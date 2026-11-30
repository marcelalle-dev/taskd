// Configuration de Next.js. Ce fichier est lu au démarrage (npm run dev / npm run build / npm start).
import type { NextConfig } from "next";

// Adresse de la passerelle de l'API, SANS /api/v1 (ex. http://localhost:8080).
// Variable lue côté serveur uniquement (pas de préfixe NEXT_PUBLIC_) : elle
// n'est jamais envoyée au navigateur. À définir dans .env.local (non versionné).
const apiOrigin = (process.env.TASKD_API_ORIGIN ?? "").replace(/\/$/, "");

const nextConfig: NextConfig = {
  // Dit à Next que la racine du projet est CE dossier.
  turbopack: {
    root: process.cwd(),
  },

  // Proxy de développement / production : le navigateur appelle /api/v1/... sur
  // l'origine du site, et Next transmet à la passerelle. Le cookie HttpOnly
  // `taskd_session` reste ainsi un cookie "même origine" : pas de CORS à ouvrir.
  async rewrites() {
    if (!apiOrigin) return [];
    return [{ source: "/api/v1/:path*", destination: `${apiOrigin}/api/v1/:path*` }];
  },
};

export default nextConfig;
