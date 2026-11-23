// ============================================================
// api.ts : TOUS les échanges de données du site passent par ici.
//
// Deux fonctionnements possibles :
//  - NEXT_PUBLIC_API_URL est défini (fichier .env.local) : les appels
//    partent vers le vrai backend, en JSON.
//  - Sinon, "mode démo" : tout est rangé dans le localStorage du
//    navigateur, pour pouvoir tester le site sans serveur.
//
// Les pages n'utilisent que l'objet `api` exporté en bas du fichier :
// brancher le backend ne demandera de modifier QUE ce fichier.
// ============================================================

import { demoApplicants, demoPublicOffers } from "./demo-data";
import { getSession } from "./session";
import type { Applicant, Attachment, Decision, NewOffer, NewTask, Offer, Role, Session, Task, User } from "./types";

// Les variables qui commencent par NEXT_PUBLIC_ sont lisibles dans le navigateur.
// .replace(/\/$/, "") enlève un éventuel "/" final pour éviter les "//" dans les URL.
const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");
export const DEMO_MODE = API_URL === "";

export type RegisterPayload = {
  lastName: string;
  firstName: string;
  phone: string;
  email: string;
  profession: string;
  password: string;
  role: Role;
};

// Une erreur "propre", avec un message en français affichable tel quel.
export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.status = status;
  }
}

// ------------------------------------------------------------------
// Appels vers le vrai backend
// ------------------------------------------------------------------

async function http<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getSession()?.token;
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError("Impossible de joindre le serveur. Vérifiez votre connexion.");
  }
  if (!response.ok) {
    let message = `Erreur ${response.status}`;
    try {
      const body = (await response.json()) as { message?: string };
      if (body.message) message = body.message;
    } catch {
      /* la réponse n'était pas du JSON : on garde le message générique */
    }
    throw new ApiError(message, response.status);
  }
  // 204 = "réussi, mais rien à renvoyer"
  return (response.status === 204 ? undefined : await response.json()) as T;
}

// Envoi d'un fichier avec suivi de progression (fetch ne sait pas le faire,
// XMLHttpRequest si). onProgress reçoit un nombre de 0 à 100.
function uploadWithProgress(file: File, onProgress: (percent: number) => void): Promise<Attachment> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_URL}/attachments`);
    const token = getSession()?.token;
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve(JSON.parse(xhr.responseText) as Attachment);
      else reject(new ApiError(`Envoi refusé (${xhr.status})`, xhr.status));
    };
    xhr.onerror = () => reject(new ApiError("Impossible d'envoyer le fichier."));
    const form = new FormData();
    form.append("file", file);
    xhr.send(form);
  });
}

// ------------------------------------------------------------------
// Mode démo (localStorage)
// ------------------------------------------------------------------

const KEYS = {
  users: "taskd.demo.users",
  offers: "taskd.demo.offers",
  decisions: "taskd.demo.decisions",
  applications: "taskd.demo.applications",
};

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* stockage plein ou bloqué : la donnée ne sera pas conservée */
  }
}

// Petite attente pour imiter le temps de réponse d'un serveur.
const wait = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms));
const today = () => new Date().toISOString().slice(0, 10);

export function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

const demo = {
  async register(payload: RegisterPayload): Promise<Session> {
    await wait();
    const users = load<User[]>(KEYS.users, []);
    if (users.some((u) => u.email.toLowerCase() === payload.email.toLowerCase())) {
      throw new ApiError("Un compte existe déjà avec cet email.", 409);
    }
    // En mode démo, le mot de passe n'est JAMAIS enregistré : on le retire avant de sauvegarder.
    const { password: _password, ...profile } = payload;
    void _password;
    const user: User = { id: newId(), ...profile };
    save(KEYS.users, [...users, user]);
    return { token: `demo-${user.id}`, user };
  },

  async login(identifier: string, _password: string): Promise<Session> {
    await wait();
    void _password; // en démo, n'importe quel mot de passe est accepté
    const users = load<User[]>(KEYS.users, []);
    const known = users.find((u) => u.email.toLowerCase() === identifier.trim().toLowerCase());
    const user: User = known ?? {
      id: newId(),
      lastName: identifier.split("@")[0],
      firstName: "",
      email: identifier.trim(),
      phone: "",
      profession: "",
      role: "client",
    };
    return { token: `demo-${user.id}`, user };
  },

  async listOffers(): Promise<Offer[]> {
    await wait(150);
    return load<Offer[]>(KEYS.offers, []);
  },

  async getOffer(id: string): Promise<Offer | null> {
    const offers = await demo.listOffers();
    return offers.find((o) => o.id === id) ?? null;
  },

  async createOffer(input: NewOffer): Promise<Offer> {
    await wait();
    const offer: Offer = { ...input, id: newId(), createdAt: today(), tasks: [] };
    save(KEYS.offers, [offer, ...load<Offer[]>(KEYS.offers, [])]);
    return offer;
  },

  async addTask(offerId: string, input: NewTask): Promise<Task> {
    await wait();
    const offers = load<Offer[]>(KEYS.offers, []);
    const offer = offers.find((o) => o.id === offerId);
    if (!offer) throw new ApiError("Cette offre n'existe plus.", 404);
    const task: Task = { ...input, id: newId(), offerId, status: "open", createdAt: today() };
    offer.tasks.push(task);
    save(KEYS.offers, offers);
    return task;
  },

  // En démo, on simule la progression de l'envoi : +10 % toutes les 120 ms.
  uploadAttachment(file: File, onProgress: (percent: number) => void): Promise<Attachment> {
    return new Promise((resolve) => {
      let percent = 0;
      const timer = setInterval(() => {
        percent = Math.min(100, percent + 10);
        onProgress(percent);
        if (percent === 100) {
          clearInterval(timer);
          resolve({ id: newId(), name: file.name, size: file.size, type: file.type });
        }
      }, 120);
    });
  },

  async listPublicOffers(): Promise<Offer[]> {
    await wait(150);
    return [...load<Offer[]>(KEYS.offers, []), ...demoPublicOffers];
  },

  async listApplications(): Promise<string[]> {
    return load<string[]>(KEYS.applications, []);
  },

  async applyToTask(taskId: string): Promise<void> {
    await wait();
    const applied = load<string[]>(KEYS.applications, []);
    if (!applied.includes(taskId)) save(KEYS.applications, [...applied, taskId]);
  },

  async listApplicants(): Promise<Applicant[]> {
    await wait(150);
    return demoApplicants;
  },

  async getApplicant(id: string): Promise<Applicant | null> {
    await wait(150);
    return demoApplicants.find((a) => a.id === id) ?? null;
  },

  async listDecisions(): Promise<Record<string, Decision>> {
    return load<Record<string, Decision>>(KEYS.decisions, {});
  },

  async decide(applicantId: string, decision: Decision): Promise<void> {
    await wait();
    save(KEYS.decisions, { ...load<Record<string, Decision>>(KEYS.decisions, {}), [applicantId]: decision });
  },

  async requestNewQuiz(applicantId: string): Promise<void> {
    await wait();
    void applicantId;
  },
};

// ------------------------------------------------------------------
// Même liste de fonctions, version backend.
// `typeof demo` oblige les deux versions à avoir exactement la même forme.
// Les chemins (/auth/login…) sont une proposition : à aligner sur le backend.
// ------------------------------------------------------------------

const enc = encodeURIComponent;

const remote: typeof demo = {
  register: (payload) => http("/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  login: (identifier, password) =>
    http("/auth/login", { method: "POST", body: JSON.stringify({ identifier, password }) }),
  listOffers: () => http("/offers"),
  getOffer: (id) => http(`/offers/${enc(id)}`),
  createOffer: (input) => http("/offers", { method: "POST", body: JSON.stringify(input) }),
  addTask: (offerId, input) => http(`/offers/${enc(offerId)}/tasks`, { method: "POST", body: JSON.stringify(input) }),
  uploadAttachment: uploadWithProgress,
  listPublicOffers: () => http("/offers/public"),
  listApplications: () => http("/applications"),
  applyToTask: (taskId) => http(`/tasks/${enc(taskId)}/applications`, { method: "POST" }),
  listApplicants: () => http("/applicants"),
  getApplicant: (id) => http(`/applicants/${enc(id)}`),
  listDecisions: () => http("/applicants/decisions"),
  decide: (applicantId, decision) =>
    http(`/applicants/${enc(applicantId)}/decision`, { method: "PUT", body: JSON.stringify({ decision }) }),
  requestNewQuiz: (applicantId) => http(`/applicants/${enc(applicantId)}/quiz`, { method: "POST" }),
};

export const api = DEMO_MODE ? demo : remote;

// Transforme n'importe quelle erreur en message lisible.
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return "Une erreur inattendue est survenue. Réessayez.";
}
