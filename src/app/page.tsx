// ============================================================
// page.tsx (dans src/app) : la page d'accueil, c'est-à-dire l'URL "/".
// Règle de Next.js : un fichier page.tsx = une page visitable.
// ============================================================

import { redirect } from "next/navigation";

// Pour l'instant, le site n'a pas de vraie page d'accueil :
// quand quelqu'un arrive sur "/", on l'envoie directement sur "/login".
// Plus tard, on pourra remplacer ce redirect par du contenu (présentation, boutons…).
export default function HomePage() {
  redirect("/login");
}
