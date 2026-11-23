// ============================================================
// format.ts : petites fonctions pour afficher joliment les nombres,
// les dates et les tailles de fichier (à la française).
// ============================================================

import type { Currency } from "./types";

// Intl.NumberFormat("fr-FR") écrit 30000 sous la forme "30 000".
const numberFormat = new Intl.NumberFormat("fr-FR");

export function formatAmount(value: number, currency: Currency): string {
  return `${numberFormat.format(value)} ${currency}`;
}

export function formatBudget(min: number, max: number, currency: Currency): string {
  return min === max ? formatAmount(min, currency) : `${numberFormat.format(min)} – ${formatAmount(max, currency)}`;
}

// "2026-12-05" -> "5 décembre 2026"
export function formatDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

// 31457280 -> "30 Mo"
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".0", "").replace(".", ",")} Mo`;
}

// Sécurité : n'accepte qu'un chemin interne ("/quelque-chose") comme redirection
// après connexion. Refuse "//site-pirate.com" ou "https://…" (redirection ouverte).
export function safeRedirect(target: string | undefined, fallback: string): string {
  if (target && target.startsWith("/") && !target.startsWith("//") && !target.startsWith("/\\")) return target;
  return fallback;
}
