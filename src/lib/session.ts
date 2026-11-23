// ============================================================
// session.ts : garde en mémoire la personne connectée.
// La session est rangée dans le localStorage du navigateur, pour
// rester connecté même après un rechargement de la page.
//
// On expose un petit "magasin" (store) : React peut s'y abonner
// avec useSyncExternalStore (voir auth.tsx) et se réafficher dès
// que la session change, même depuis un autre onglet.
// ============================================================

import type { Session } from "./types";

const STORAGE_KEY = "taskd.session";

// Liste des fonctions à prévenir quand la session change.
const listeners = new Set<() => void>();

// Le localStorage peut être bloqué (navigation privée, cookies refusés) :
// chaque accès est protégé par try/catch pour ne jamais faire planter la page.
function readRaw(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

// On garde la dernière valeur lue pour renvoyer LE MÊME objet tant que rien
// n'a changé (useSyncExternalStore l'exige, sinon React boucle).
let cachedRaw: string | null = null;
let cachedSession: Session | null = null;

export function getSession(): Session | null {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cachedSession = raw ? (JSON.parse(raw) as Session) : null;
    } catch {
      cachedSession = null;
    }
  }
  return cachedSession;
}

export function setSession(session: Session | null) {
  try {
    if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* stockage indisponible : la session ne survivra pas au rechargement */
  }
  listeners.forEach((notify) => notify());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  // L'événement "storage" se déclenche quand un AUTRE onglet modifie le localStorage.
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
