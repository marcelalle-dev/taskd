// ============================================================
// errors.ts : traduit les erreurs de l'API en messages français.
//
// L'API ne renvoie JAMAIS de phrase : seulement un code stable
// (error.code) et, pour une erreur de validation, la liste des champs
// fautifs (error.details[].field + .code). C'est l'interface qui
// choisit le texte affiché.
// ============================================================

import type { ApiErrorDetail } from "./types";

// Une erreur "propre" renvoyée par lib/api.ts.
export class ApiError extends Error {
  status: number; // code HTTP (0 = serveur injoignable)
  code: string; // code stable de l'API, ex. "INVALID_CREDENTIALS"
  details: ApiErrorDetail[];
  correlationId?: string; // à communiquer pour signaler un bug
  retryAfter?: number; // secondes (en-tête Retry-After, compte bloqué)

  constructor(init: {
    status: number;
    code: string;
    details?: ApiErrorDetail[];
    correlationId?: string;
    retryAfter?: number;
  }) {
    super(init.code);
    this.name = "ApiError";
    this.status = init.status;
    this.code = init.code;
    this.details = init.details ?? [];
    this.correlationId = init.correlationId;
    this.retryAfter = init.retryAfter;
  }
}

// Codes "maison" du frontend, quand l'API n'a pas pu répondre en JSON.
export const NETWORK_ERROR = "NETWORK_ERROR";
export const UNKNOWN_ERROR = "UNKNOWN_ERROR";

// Codes d'erreur cités par le contrat OpenAPI.
const MESSAGES: Record<string, string> = {
  UNAUTHENTICATED: "Votre session a expiré. Reconnectez-vous.",
  INVALID_CREDENTIALS: "Identifiant ou mot de passe incorrect.",
  ACCOUNT_LOCKED: "Trop de tentatives échouées. Votre compte est bloqué temporairement.",
  ACCOUNT_SUSPENDED: "Ce compte est suspendu. Contactez le support.",
  EMAIL_ALREADY_USED: "Un compte existe déjà avec cet email.",
  ROLE_NOT_OWNED: "Ce rôle n'est pas associé à votre compte.",
  PROFILE_INCOMPLETE: "Complétez votre profil (CV) avant de postuler.",
  ALREADY_APPLIED: "Vous avez déjà postulé à cette tâche.",
  OWN_TASK: "Vous ne pouvez pas postuler à votre propre tâche.",
  TASK_NOT_OPEN: "Cette tâche n'accepte plus de candidatures (clôturée, complète ou date limite passée).",
  NO_PLACES_LEFT: "Il n'y a plus de place disponible sur cette tâche.",
  QUIZ_LOCKED: "Ce test ne peut plus être modifié : un candidat l'a déjà passé.",
  FILE_TOO_LARGE: "Fichier trop volumineux (50 Mo maximum par fichier).",
  FILE_TYPE_NOT_ALLOWED: "Format de fichier non accepté (jpg, png, pdf, docx, ppt, pptx).",
  VALIDATION_ERROR: "Certains champs sont invalides. Vérifiez le formulaire.",
  [NETWORK_ERROR]: "Impossible de joindre le serveur. Vérifiez votre connexion.",
};

// Messages de repli quand le code n'est pas connu : on se fie au statut HTTP.
const BY_STATUS: Record<number, string> = {
  400: "La demande est invalide ou le lien a expiré.",
  401: MESSAGES.UNAUTHENTICATED,
  403: "Vous n'avez pas accès à cette action.",
  404: "Élément introuvable.",
  409: "Cette action n'est pas possible dans l'état actuel.",
  413: MESSAGES.FILE_TOO_LARGE,
  415: MESSAGES.FILE_TYPE_NOT_ALLOWED,
  422: MESSAGES.VALIDATION_ERROR,
  429: "Trop de tentatives. Réessayez plus tard.",
};

const GENERIC = "Une erreur inattendue est survenue. Réessayez.";

// Transforme n'importe quelle erreur en message affichable.
export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return GENERIC;

  let message = MESSAGES[error.code] ?? BY_STATUS[error.status] ?? (error.status >= 500 ? "Le serveur rencontre un problème. Réessayez dans un instant." : GENERIC);

  if (error.code === "ACCOUNT_LOCKED" && error.retryAfter) {
    const minutes = Math.max(1, Math.ceil(error.retryAfter / 60));
    message += ` Réessayez dans ${minutes} minute${minutes > 1 ? "s" : ""}.`;
  }
  // Pour une erreur serveur, on donne la référence à communiquer au support.
  if (error.status >= 500 && error.correlationId) message += ` (référence : ${error.correlationId})`;
  return message;
}

// Codes de champ (error.details[].code) cités par le contrat.
const FIELD_MESSAGES: Record<string, string> = {
  INVALID_FORMAT: "Format invalide.",
  TOO_SHORT: "Trop court.",
};

// Transforme error.details en { nomDuChamp: "message" }, pour l'afficher
// sous chaque champ du formulaire. Les clés sont les noms de champs de l'API.
export function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError)) return {};
  const result: Record<string, string> = {};
  for (const detail of error.details) {
    if (!detail.field) continue;
    result[detail.field] = (detail.code && FIELD_MESSAGES[detail.code]) || "Valeur invalide.";
  }
  return result;
}

export function isApiError(error: unknown, code: string): boolean {
  return error instanceof ApiError && error.code === code;
}
