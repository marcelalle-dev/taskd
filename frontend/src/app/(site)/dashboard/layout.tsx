// ============================================================
// dashboard/layout.tsx : toutes les pages /dashboard/... sont
// réservées aux personnes connectées. Plutôt que de répéter
// <RequireAuth> dans chaque page, on l'applique une fois ici :
// un layout enveloppe toutes les pages de son dossier.
// ============================================================

import type { ReactNode } from "react";
import { RequireAuth } from "@/components/RequireAuth";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <RequireAuth>{children}</RequireAuth>;
}
