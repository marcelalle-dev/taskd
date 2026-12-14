// ============================================================
// (site)/layout.tsx : l'enveloppe des pages qui ont la barre du haut
// et le pied de page.
//
// Les parenthèses dans le nom du dossier "(site)" sont une règle de
// Next.js : ce dossier REGROUPE des pages sans apparaître dans l'URL.
// Ainsi src/app/(site)/tasks/page.tsx correspond à l'URL "/tasks".
// Les pages /login et /register restent en dehors : elles n'ont pas de menu.
// ============================================================

import type { ReactNode } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      {/* flex: 1 -> le contenu pousse le pied de page tout en bas de l'écran */}
      <main style={{ flex: 1 }}>{children}</main>
      <SiteFooter />
    </>
  );
}
