"use client";
// ============================================================
// useSession.ts : un "hook" React pour savoir qui est connecté.
// Utilisation dans un composant client :
//   const { user, role, ready, logout } = useSession();
//
// `ready` vaut false tant que GET /me n'a pas répondu : on attend
// `ready` avant de rediriger vers /login, sinon on éjecterait tout
// le monde au premier affichage.
// ============================================================

import { useEffect, useSyncExternalStore } from "react";
import { getServerSessionState, getSessionState, loadSession, logout, subscribe, switchRole } from "./session";

export function useSession() {
  const session = useSyncExternalStore(subscribe, getSessionState, getServerSessionState);

  // Premier composant affiché : on demande au serveur qui est connecté.
  useEffect(() => {
    void loadSession();
  }, []);

  return {
    user: session.user,
    role: session.activeRole, // rôle avec lequel l'interface s'affiche
    ready: session.status !== "loading",
    logout,
    switchRole,
  };
}
