"use client";
// ============================================================
// RequireAuth.tsx : protège une page réservée aux personnes connectées.
// Si personne n'est connecté (GET /me -> 401), on renvoie vers /login
// en retenant la page demandée (?redirect=...).
//
// Attention : c'est un confort d'affichage, pas une sécurité. La vraie
// protection des données est faite par l'API (cookie de session + rôle).
// ============================================================

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { errorMessage } from "@/lib/api";
import type { Role } from "@/lib/types";
import { useSession } from "@/lib/useSession";
import styles from "./RequireAuth.module.css";

const ROLE_LABELS: Record<Role, string> = { delegator: "délégueurs", collaborator: "collaborateurs" };

type RequireAuthProps = {
  role?: Role; // si précisé, seul ce rôle (actif) peut voir la page
  children: ReactNode;
};

export function RequireAuth({ role, children }: RequireAuthProps) {
  const { user, role: activeRole, ready, switchRole } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [switchError, setSwitchError] = useState<string | null>(null);

  // Si la session disparaît après avoir existé (déconnexion volontaire),
  // on retourne à l'accueil plutôt que sur /login.
  const wasLoggedIn = useRef(false);
  useEffect(() => {
    if (user) wasLoggedIn.current = true;
  }, [user]);

  useEffect(() => {
    if (!ready || user) return;
    router.replace(wasLoggedIn.current ? "/" : `/login?redirect=${encodeURIComponent(pathname)}`);
  }, [ready, user, router, pathname]);

  if (!ready || !user) {
    return <p className={styles.message}>Chargement…</p>;
  }

  if (role && activeRole !== role) {
    // Compte à deux rôles : on propose de basculer (PATCH /auth/active-role).
    if (user.roles.includes(role)) {
      return (
        <div className={styles.message}>
          <p>Cette page est réservée aux {ROLE_LABELS[role]}.</p>
          <Button
            onClick={() => {
              setSwitchError(null);
              switchRole(role).catch((error) => setSwitchError(errorMessage(error)));
            }}
          >
            Passer en {role === "delegator" ? "délégueur" : "collaborateur"}
          </Button>
          {switchError && <p role="alert">{switchError}</p>}
        </div>
      );
    }
    return <p className={styles.message}>Cette page est réservée aux {ROLE_LABELS[role]}.</p>;
  }

  return <>{children}</>;
}
