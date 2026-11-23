"use client";
// ============================================================
// RequireAuth.tsx : protège une page réservée aux personnes connectées.
// Si personne n'est connecté, on renvoie vers /login en retenant la
// page demandée (?redirect=...) pour y revenir après la connexion.
//
// Attention : c'est un confort d'affichage, pas une sécurité. La vraie
// protection des données doit être faite par le backend.
// ============================================================

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { useSession } from "@/lib/useSession";
import type { Role } from "@/lib/types";
import styles from "./RequireAuth.module.css";

type RequireAuthProps = {
  role?: Role; // si précisé, seule cette sorte de compte peut voir la page
  children: ReactNode;
};

export function RequireAuth({ role, children }: RequireAuthProps) {
  const { user, ready } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  // Retient si quelqu'un était connecté sur cette page : si la session
  // disparaît ensuite, c'est une déconnexion volontaire -> retour à l'accueil
  // (et non vers /login, qui proposerait de se reconnecter aussitôt).
  const wasLoggedIn = useRef(false);
  useEffect(() => {
    if (user) wasLoggedIn.current = true;
  }, [user]);

  useEffect(() => {
    // On attend d'avoir lu la session dans le navigateur avant de décider.
    if (!ready || user) return;
    router.replace(wasLoggedIn.current ? "/" : `/login?redirect=${encodeURIComponent(pathname)}`);
  }, [ready, user, router, pathname]);

  if (!ready || !user) {
    return <p className={styles.message}>Chargement…</p>;
  }

  if (role && user.role !== role) {
    return (
      <p className={styles.message}>
        Cette page est réservée aux comptes {role === "client" ? "clients" : "prestataires"}.
      </p>
    );
  }

  return <>{children}</>;
}
