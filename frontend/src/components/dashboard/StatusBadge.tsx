// ============================================================
// StatusBadge.tsx : la petite pastille colorée qui indique l'état
// d'une tâche ou d'une offre (statuts du contrat OpenAPI).
// ============================================================

import type { OfferStatus, TaskStatus } from "@/lib/types";
import styles from "./dashboard.module.css";

// Record<TaskStatus, ...> oblige à prévoir TOUS les statuts (sinon erreur TypeScript).
const TASK_LABELS: Record<TaskStatus, { text: string; className: string }> = {
  draft: { text: "Brouillon", className: styles.badgeProgress },
  published: { text: "Publiée", className: styles.badgeOpen },
  assigned: { text: "Attribuée", className: styles.badgeProgress },
  in_progress: { text: "En cours", className: styles.badgeProgress },
  delivered: { text: "Livrée", className: styles.badgeProgress },
  completed: { text: "Terminée", className: styles.badgeDone },
  cancelled: { text: "Annulée", className: styles.badgeRejected },
  disputed: { text: "En litige", className: styles.badgeRejected },
};

const OFFER_LABELS: Record<OfferStatus, { text: string; className: string }> = {
  draft: { text: "Brouillon", className: styles.badgeProgress },
  pending: { text: "En attente", className: styles.badgeOpen },
  in_progress: { text: "En cours", className: styles.badgeProgress },
  completed: { text: "Terminée", className: styles.badgeDone },
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  const { text, className } = TASK_LABELS[status] ?? { text: status, className: styles.badgeOpen };
  return <span className={`${styles.badge} ${className}`}>{text}</span>;
}

export function OfferStatusBadge({ status }: { status: OfferStatus }) {
  const { text, className } = OFFER_LABELS[status] ?? { text: status, className: styles.badgeOpen };
  return <span className={`${styles.badge} ${className}`}>{text}</span>;
}
