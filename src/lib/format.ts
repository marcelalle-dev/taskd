// ============================================================
// format.ts : petites fonctions pour afficher joliment les nombres,
// les dates et les tailles de fichier (à la française), et pour
// convertir les dates saisies au format attendu par l'API.
// ============================================================

import type { ApplicationStatus, Level, Money } from "./types";

// Intl.NumberFormat("fr-FR") écrit 30000 sous la forme "30 000".
const numberFormat = new Intl.NumberFormat("fr-FR");

export function formatAmount(value: number, currency = "XOF"): string {
  return `${numberFormat.format(value)} ${currency}`;
}

// { min: 30000, max: 60000, currency: "XOF" } -> "30 000 – 60 000 XOF"
export function formatMoney(money: Money | undefined | null): string {
  if (!money) return "—";
  return money.min === money.max
    ? formatAmount(money.min, money.currency)
    : `${numberFormat.format(money.min)} – ${formatAmount(money.max, money.currency)}`;
}

// Accepte "2026-12-05" comme "2026-12-05T22:59:59Z" -> "5 décembre 2026"
export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

// Date choisie dans <input type="date"> ("AAAA-MM-JJ") -> ISO 8601 avec fuseau.
// On prend la FIN de la journée locale (23:59:59), convertie en UTC par toISOString().
export function dateInputToIso(day: string): string {
  return new Date(`${day}T23:59:59`).toISOString();
}

// Inverse : ISO -> "AAAA-MM-JJ" (jour local) pour pré-remplir un <input type="date">.
export function isoToDateInput(iso: string | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// "AAAA-MM-JJ" de demain (jour local) : la date limite doit être au plus tôt demain.
export function tomorrowDateInput(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return isoToDateInput(date.toISOString());
}

// 31457280 -> "30 Mo"
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".0", "").replace(".", ",")} Mo`;
}

export const LEVEL_LABELS: Record<Level, string> = {
  beginner: "Débutant",
  intermediate: "Intermédiaire",
  advanced: "Avancé",
  expert: "Expert",
};

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  pending_quiz: "Quiz en cours",
  submitted: "Reçue",
  selected: "Retenue (attend la réponse)",
  accepted: "Acceptée",
  rejected: "Refusée",
  declined: "Déclinée",
  withdrawn: "Retirée",
  expired: "Expirée",
};

// Sécurité : n'accepte qu'un chemin interne ("/quelque-chose") comme redirection
// après connexion. Refuse "//site-pirate.com" ou "https://…" (redirection ouverte).
export function safeRedirect(target: string | undefined, fallback: string): string {
  if (target && target.startsWith("/") && !target.startsWith("//") && !target.startsWith("/\\")) return target;
  return fallback;
}
