"use client";
// ============================================================
// useSession.ts : un "hook" React pour savoir qui est connecté.
// Utilisation dans un composant client :
//   const { session, ready, logout } = useSession();
//
// `ready` vaut false pendant le tout premier affichage : le serveur
// ne connaît pas le localStorage du navigateur, donc on ne sait pas
// encore si quelqu'un est connecté. On attend `ready` avant de
// rediriger vers /login, sinon on éjecterait tout le monde.
// ============================================================

import { useCallback, useSyncExternalStore } from "react";
import { getSession, setSession, subscribe } from "./session";

// Abonnement "vide" : sert seulement à savoir si on est côté navigateur.
const noop = () => () => {};

export function useSession() {
  // 3e argument = la valeur utilisée côté serveur (pas de session connue).
  const session = useSyncExternalStore(subscribe, getSession, () => null);
  const ready = useSyncExternalStore(noop, () => true, () => false);

  const logout = useCallback(() => setSession(null), []);

  return { session, user: session?.user ?? null, ready, logout };
}
