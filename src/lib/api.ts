// ============================================================
// api.ts : TOUS les échanges avec l'API passent par ici.
//
// Règles du contrat OpenAPI (taskd-api-contract.openapi.yaml) :
//  - toutes les routes sont sous /api/v1 (la passerelle) ;
//  - l'authentification passe par le cookie HttpOnly `taskd_session`,
//    posé et lu par le serveur : le navigateur l'envoie tout seul grâce à
//    `credentials: "include"`. Le frontend ne voit et ne stocke JAMAIS
//    de jeton (ni localStorage, ni en-tête Authorization) ;
//  - les erreurs arrivent sous la forme { error: { code, details } }
//    et sont traduites en français par lib/errors.ts.
//
// Par défaut, on appelle "/api/v1" sur la MÊME origine que le site :
// next.config.ts redirige ces appels vers la passerelle (voir README).
// ============================================================

import { ApiError, NETWORK_ERROR, UNKNOWN_ERROR } from "./errors";
import type {
  Application,
  ApiErrorBody,
  AttemptState,
  Attachment,
  Cv,
  CvInput,
  JobProfile,
  Offer,
  OfferInput,
  OfferStatus,
  OfferSummary,
  OpenTaskDetail,
  OpenTaskSummary,
  Page,
  PublicProfile,
  Quiz,
  QuizAttempt,
  QuizAttemptSummary,
  QuizInput,
  RegisterRequest,
  Role,
  Skill,
  Task,
  TaskStep1,
  TaskUpdate,
  User,
} from "./types";

// "/api/v1" (même origine, via le proxy de next.config.ts) sauf réglage contraire.
const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api/v1").replace(/\/$/, "");

// Appelé quand une requête authentifiée reçoit 401 (session expirée) :
// lib/session.ts s'y abonne pour repasser l'interface en "déconnecté".
let onUnauthenticated: (() => void) | null = null;
export function setUnauthenticatedHandler(handler: (() => void) | null) {
  onUnauthenticated = handler;
}

// Lit le corps d'erreur { error: { code, details, correlation_id } }.
async function toApiError(response: Response): Promise<ApiError> {
  let body: Partial<ApiErrorBody> = {};
  try {
    body = (await response.json()) as ApiErrorBody;
  } catch {
    /* pas de JSON : on garde un code générique */
  }
  const retry = Number(response.headers.get("Retry-After"));
  return new ApiError({
    status: response.status,
    code: body.error?.code ?? UNKNOWN_ERROR,
    details: body.error?.details,
    correlationId: body.error?.correlation_id,
    retryAfter: Number.isFinite(retry) && retry > 0 ? retry : undefined,
  });
}

type Query = Record<string, string | number | boolean | string[] | undefined | null>;

// Construit "?page=1&skill_ids=a,b" en ignorant les valeurs vides.
// skill_ids : style "form", explode: false -> valeurs séparées par des virgules.
function queryString(query?: Query): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) {
      if (value.length > 0) params.set(key, value.join(","));
    } else {
      params.set(key, String(value));
    }
  }
  const text = params.toString();
  return text ? `?${text}` : "";
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown; // objet JSON, ou FormData pour un fichier
  query?: Query;
};

async function request<T>(path: string, { method = "GET", body, query }: RequestOptions = {}): Promise<T> {
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}${queryString(query)}`, {
      method,
      credentials: "include", // envoie / reçoit le cookie taskd_session
      headers: {
        Accept: "application/json",
        // Pour un FormData, le navigateur fixe lui-même Content-Type (avec la "boundary").
        ...(body !== undefined && !isForm ? { "Content-Type": "application/json" } : {}),
      },
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    });
  } catch {
    throw new ApiError({ status: 0, code: NETWORK_ERROR });
  }

  if (!response.ok) {
    const error = await toApiError(response);
    // Session expirée sur une route protégée : on prévient la session.
    // (Sur /auth/login, un 401 veut dire "mauvais identifiants", pas "expiré".)
    if (response.status === 401 && !path.startsWith("/auth/")) onUnauthenticated?.();
    throw error;
  }
  // 202 / 204 : réussi, rien à lire.
  if (response.status === 204 || response.status === 202) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

// Envoi d'un fichier avec suivi de progression (fetch ne le permet pas,
// XMLHttpRequest si). onProgress reçoit un nombre de 0 à 100.
function uploadAttachment(taskId: string, file: File, onProgress: (percent: number) => void): Promise<Attachment> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE}/tasks/${enc(taskId)}/attachments`);
    xhr.withCredentials = true; // équivalent de credentials: "include"
    xhr.setRequestHeader("Accept", "application/json");
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(JSON.parse(xhr.responseText) as Attachment);
        return;
      }
      let body: Partial<ApiErrorBody> = {};
      try {
        body = JSON.parse(xhr.responseText) as ApiErrorBody;
      } catch {
        /* pas de JSON */
      }
      if (xhr.status === 401) onUnauthenticated?.();
      reject(
        new ApiError({
          status: xhr.status,
          code: body.error?.code ?? UNKNOWN_ERROR,
          details: body.error?.details,
          correlationId: body.error?.correlation_id,
        }),
      );
    };
    xhr.onerror = () => reject(new ApiError({ status: 0, code: NETWORK_ERROR }));
    const form = new FormData();
    form.append("file", file); // un seul fichier par requête
    xhr.send(form);
  });
}

const enc = encodeURIComponent;

// ------------------------------------------------------------------
// Les routes du contrat, regroupées par domaine.
// ------------------------------------------------------------------

export const api = {
  // ----- Auth -----
  register: (payload: RegisterRequest) => request<User>("/auth/register", { method: "POST", body: payload }),
  login: (identifier: string, password: string) =>
    request<User>("/auth/login", { method: "POST", body: { identifier, password } }),
  logout: () => request<void>("/auth/logout", { method: "POST" }),
  me: () => request<User>("/me"),
  setActiveRole: (activeRole: Role) =>
    request<{ role?: Role; activeRole?: Role }>("/auth/active-role", { method: "PATCH", body: { activeRole } }),

  // ----- Profil & CV -----
  listJobProfiles: () => request<JobProfile[]>("/me/job-profiles"),
  addJobProfile: (title: string) => request<JobProfile>("/me/job-profiles", { method: "POST", body: { title } }),
  deleteJobProfile: (id: string) => request<void>(`/me/job-profiles/${enc(id)}`, { method: "DELETE" }),
  getCv: () => request<Cv>("/me/cv"),
  saveCv: (cv: CvInput) => request<Cv>("/me/cv", { method: "PUT", body: cv }),
  getCollaboratorProfile: (userId: string, taskId?: string) =>
    request<PublicProfile>(`/collaborators/${enc(userId)}/profile`, { query: { task_id: taskId } }),

  // ----- Compétences -----
  listSkills: (q?: string) => request<Skill[]>("/skills", { query: { q } }),

  // ----- Offres -----
  listMyOffers: (params: { q?: string; status?: OfferStatus; page?: number; page_size?: number } = {}) =>
    request<Page<OfferSummary>>("/me/offers", { query: params }),
  createOffer: (input: OfferInput) => request<Offer>("/offers", { method: "POST", body: input }),
  getOffer: (offerId: string) => request<Offer>(`/offers/${enc(offerId)}`),
  updateOffer: (offerId: string, input: OfferInput) =>
    request<Offer>(`/offers/${enc(offerId)}`, { method: "PATCH", body: input }),
  publishOffer: (offerId: string) => request<Offer>(`/offers/${enc(offerId)}/publish`, { method: "POST" }),

  // ----- Tâches -----
  createTask: (offerId: string, step1: TaskStep1) =>
    request<Task>(`/offers/${enc(offerId)}/tasks`, { method: "POST", body: step1 }),
  getTask: (taskId: string) => request<Task>(`/tasks/${enc(taskId)}`),
  updateTask: (taskId: string, update: TaskUpdate) =>
    request<Task>(`/tasks/${enc(taskId)}`, { method: "PATCH", body: update }),
  publishTask: (taskId: string) => request<Task>(`/tasks/${enc(taskId)}/publish`, { method: "POST" }),
  uploadAttachment,
  deleteAttachment: (taskId: string, attachmentId: string) =>
    request<void>(`/tasks/${enc(taskId)}/attachments/${enc(attachmentId)}`, { method: "DELETE" }),
  getAttachmentUrl: (attachmentId: string) =>
    request<{ url: string; expires_at: string }>(`/attachments/${enc(attachmentId)}/download-url`),

  // ----- Quiz (côté délégueur) -----
  getQuiz: (taskId: string) => request<Quiz>(`/tasks/${enc(taskId)}/quiz`),
  saveQuiz: (taskId: string, quiz: QuizInput) => request<Quiz>(`/tasks/${enc(taskId)}/quiz`, { method: "PUT", body: quiz }),

  // ----- Tâches ouvertes (côté collaborateur) -----
  listOpenTasks: (params: { q?: string; skill_ids?: string[]; page?: number; page_size?: number } = {}) =>
    request<Page<OpenTaskSummary>>("/open-tasks", { query: params }),
  getOpenTask: (taskId: string) => request<OpenTaskDetail>(`/open-tasks/${enc(taskId)}`),

  // ----- Candidatures -----
  apply: (taskId: string, motivation_message?: string) =>
    request<{ application: Application; quiz_attempt: QuizAttempt | null }>(`/tasks/${enc(taskId)}/applications`, {
      method: "POST",
      body: motivation_message ? { motivation_message } : {},
    }),
  listTaskApplications: (taskId: string, includeRejected = false) =>
    request<Application[]>(`/tasks/${enc(taskId)}/applications`, { query: { include_rejected: includeRejected } }),
  withdrawApplication: (applicationId: string) =>
    request<void>(`/applications/${enc(applicationId)}`, { method: "DELETE" }),
  acceptApplication: (applicationId: string, agreed_amount: number) =>
    request<Application>(`/applications/${enc(applicationId)}/accept`, { method: "POST", body: { agreed_amount } }),
  rejectApplication: (applicationId: string, reason?: string) =>
    request<Application>(`/applications/${enc(applicationId)}/reject`, {
      method: "POST",
      body: reason ? { reason } : {},
    }),
  retestApplication: (applicationId: string) =>
    request<void>(`/applications/${enc(applicationId)}/retest`, { method: "POST" }),
  respondToSelection: (applicationId: string, decision: "accept" | "decline") =>
    request<Application>(`/applications/${enc(applicationId)}/respond`, { method: "POST", body: { decision } }),

  // ----- Passage d'un quiz (côté candidat) -----
  listMyQuizAttempts: () => request<QuizAttemptSummary[]>("/me/quiz-attempts"),
  getCurrentQuestion: (attemptId: string) => request<AttemptState>(`/quiz-attempts/${enc(attemptId)}/current-question`),
  answerQuestion: (attemptId: string, question_id: string, option_id: string) =>
    request<AttemptState>(`/quiz-attempts/${enc(attemptId)}/answers`, {
      method: "POST",
      body: { question_id, option_id },
    }),
};

// Ré-exportés pour que les composants n'importent qu'un seul module.
export { ApiError, errorMessage, fieldErrors, isApiError } from "./errors";
