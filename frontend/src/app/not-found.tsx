// ============================================================
// not-found.tsx : page affichée quand l'adresse n'existe pas (erreur 404).
// Next.js l'utilise automatiquement grâce à son nom de fichier.
// ============================================================

import { ButtonLink } from "@/components/Button";

export default function NotFound() {
  return (
    <main style={{ display: "grid", flex: 1, placeItems: "center", padding: "4rem 1.5rem", textAlign: "center" }}>
      <div>
        <p style={{ margin: 0, color: "var(--color-primary)", fontWeight: 800, fontSize: "4rem" }}>404</p>
        <h1 style={{ margin: "0.5rem 0 1rem" }}>Page introuvable</h1>
        <p style={{ margin: "0 0 2rem", color: "var(--color-muted)" }}>
          L&apos;adresse demandée n&apos;existe pas ou a été déplacée.
        </p>
        <ButtonLink href="/">Retour à l&apos;accueil</ButtonLink>
      </div>
    </main>
  );
}
