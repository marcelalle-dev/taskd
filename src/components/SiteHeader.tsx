"use client";
// ============================================================
// SiteHeader.tsx : la barre du haut, présente sur toutes les pages
// (sauf connexion / inscription).
//
// Elle change selon la personne :
//  - visiteur      : Chercher / Déléguer / Pourquoi TaskD + S'inscrire / Se connecter
//  - client        : Mes offres / Trouver un postulant / Suivi / Historiques
//  - prestataire   : Chercher une tâche / Suivi / Historiques
// (maquettes "MacBook Pro - 6/8" et "profil postulant").
// ============================================================

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ButtonLink } from "@/components/Button";
import { BellIcon, ChatIcon, CloseIcon, LogoutIcon, MenuIcon } from "@/components/Icons";
import { Logo } from "@/components/Logo";
import { useSession } from "@/lib/useSession";
import styles from "./SiteHeader.module.css";

type NavItem = { href: string; label: string };

const PUBLIC_NAV: NavItem[] = [
  { href: "/tasks", label: "Chercher une tâche" },
  { href: "/delegate", label: "Déléguer une tâche" },
  { href: "/#pourquoi", label: "Pourquoi TaskD" },
];

const CLIENT_NAV: NavItem[] = [
  { href: "/dashboard/offers", label: "Mes offres" },
  { href: "/dashboard/applicants", label: "Trouver un postulant" },
  { href: "/dashboard/tracking", label: "Suivi de tâches" },
  { href: "/dashboard/history", label: "Historiques" },
];

const FREELANCER_NAV: NavItem[] = [
  { href: "/tasks", label: "Chercher une tâche" },
  { href: "/dashboard/tracking", label: "Suivi de tâches" },
  { href: "/dashboard/history", label: "Historiques" },
];

export function SiteHeader() {
  const pathname = usePathname(); // l'URL actuelle, ex. "/delegate"
  const router = useRouter();
  const { user, ready, logout } = useSession();
  const [menuOpen, setMenuOpen] = useState(false); // menu mobile ouvert ?
  const [accountOpen, setAccountOpen] = useState(false); // menu du compte ouvert ?

  const nav = !user ? PUBLIC_NAV : user.role === "client" ? CLIENT_NAV : FREELANCER_NAV;

  // Un lien est "actif" si l'URL commence par son adresse (ex. /delegate/123 -> "Déléguer").
  const isActive = (href: string) => !href.includes("#") && (pathname === href || pathname.startsWith(`${href}/`));

  function handleLogout() {
    logout();
    setAccountOpen(false);
    setMenuOpen(false);
    router.push("/");
  }

  // Initiales affichées dans la pastille du compte : "Jim HESSANON" -> "JH"
  const initials = user ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase() || "?" : "";

  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <Logo />

        {/* Tant que `ready` est faux, on ne sait pas encore qui est connecté :
            on masque menu et boutons pour éviter qu'ils "clignotent". */}
        <div className={`${styles.collapsible} ${menuOpen ? styles.open : ""} ${ready ? "" : styles.hidden}`}>
          <nav aria-label="Navigation principale">
            <ul className={styles.nav}>
              {nav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={isActive(item.href) ? `${styles.link} ${styles.active}` : styles.link}
                    // aria-current indique la page en cours aux lecteurs d'écran
                    aria-current={isActive(item.href) ? "page" : undefined}
                    onClick={() => setMenuOpen(false)}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {!user ? (
            <div className={styles.actions}>
              <ButtonLink href="/register" variant="ghost" size="sm" onClick={() => setMenuOpen(false)}>
                S&apos;inscrire
              </ButtonLink>
              <ButtonLink href="/login" size="sm" onClick={() => setMenuOpen(false)}>
                Se Connecter
              </ButtonLink>
            </div>
          ) : (
            <div className={styles.actions}>
              <button type="button" className={styles.iconButton} aria-label="Messages">
                <ChatIcon />
              </button>
              <button type="button" className={styles.iconButton} aria-label="Notifications">
                <BellIcon />
              </button>
              <div className={styles.account}>
                <button
                  type="button"
                  className={styles.avatar}
                  aria-label="Mon compte"
                  aria-expanded={accountOpen}
                  onClick={() => setAccountOpen(!accountOpen)}
                >
                  {initials}
                </button>
                {accountOpen && (
                  <div className={styles.dropdown}>
                    <p className={styles.userName}>
                      {user.firstName} {user.lastName}
                    </p>
                    <p className={styles.userEmail}>{user.email}</p>
                    <button type="button" className={styles.logout} onClick={handleLogout}>
                      <LogoutIcon size={18} /> Se déconnecter
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Bouton "hamburger", visible seulement sur petit écran */}
        <button
          type="button"
          className={styles.burger}
          aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>
    </header>
  );
}
