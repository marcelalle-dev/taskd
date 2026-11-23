// ============================================================
// StatusBadge.tsx : la petite pastille colorée qui indique l'état
// d'une tâche ("Ouverte", "En cours", "Terminée").
// ============================================================

import type { TaskStatus } from "@/lib/types";
import styles from "./dashboard.module.css";

// Un objet "dictionnaire" : pour chaque statut, son texte et sa couleur.
// Record<TaskStatus, ...> oblige à prévoir TOUS les statuts (sinon erreur TypeScript).
const LABELS: Record<TaskStatus, { text: string; className: string }> = {
  open: { text: "Ouverte", className: styles.badgeOpen },
  in_progress: { text: "En cours", className: styles.badgeProgress },
  done: { text: "Terminée", className: styles.badgeDone },
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  const { text, className } = LABELS[status];
  return <span className={`${styles.badge} ${className}`}>{text}</span>;
}
