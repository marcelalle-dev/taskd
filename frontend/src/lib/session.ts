// ============================================================
// session.ts : la personne connectée, gardée EN MÉMOIRE seulement.
//
// La preuve de connexion est le cookie HttpOnly `taskd_session`, que
// le JavaScript ne peut pas lire (c'est voulu : un script malveillant
// ne peut pas le voler). Rien n'est donc écrit dans le localStorage.
//
// Au chargement du site, on demande au serveur "qui suis-je ?"
// (GET /me) : 200 -> connecté, 401 -> visiteur.
//
// On expose un petit "magasin" (store) auquel React s'abonne avec
// useSyncExternalStore (voir useSession.ts).
// ============================================================

import { api, setUnauthenticatedHandler } from "./api";
import type { Role, User } from "./types";

export type SessionState = {
  status: "loading" | "authenticated" | "anonymous";
  user: User | null;
  // Rôle avec lequel l'interface s'affiche (un compte peut avoir les deux rôles).
  activeRole: Role | null;
};

const LOADING: SessionState = { status: "loading", user: null, activeRole: null };
const ANONYMOUS: SessionState = { status: "anonymous", user: null, activeRole: null };

let state: SessionState = LOADING;
const listeners = new Set<() => void>();

function emit(next: SessionState) {
  state = next;
  listeners.forEach((notify) => notify());
}

// Le contrat ne renvoie pas le rôle actif dans GET /me (seulement `roles`).
// On garde donc le rôle choisi s'il appartient toujours au compte, sinon le premier.
function pickRole(user: User, preferred: Role | null): Role | null {
  if (preferred && user.roles.includes(preferred)) return preferred;
  return user.roles[0] ?? null;
}

export function getSessionState(): SessionState {
  return state;
}

export function getServerSessionState(): SessionState {
  return LOADING;
}

// Appelé après une connexion / inscription réussie, ou après GET /me.
export function setUser(user: User) {
  emit({ status: "authenticated", user, activeRole: pickRole(user, state.activeRole) });
}

export function clearSession() {
  emit(ANONYMOUS);
}

// Session expirée pendant la navigation (401 sur une route protégée).
setUnauthenticatedHandler(() => {
  if (state.status === "authenticated") clearSession();
});

// Charge la session une seule fois (même si plusieurs composants le demandent).
let loading: Promise<void> | null = null;
export function loadSession(): Promise<void> {
  if (!loading) {
    loading = api
      .me()
      .then(setUser)
      .catch(() => clearSession()); // 401 (pas de session) ou serveur injoignable
  }
  return loading;
}

export async function logout() {
  try {
    await api.logout(); // invalide la session côté serveur et efface le cookie
  } finally {
    clearSession();
  }
}

// Bascule de rôle pour un compte qui possède les deux (PATCH /auth/active-role).
export async function switchRole(role: Role) {
  await api.setActiveRole(role);
  if (state.user) emit({ ...state, activeRole: role });
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
