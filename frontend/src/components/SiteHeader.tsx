"use client";
// ============================================================
// SiteHeader.tsx : la barre du haut, présente sur toutes les pages
// (sauf connexion / inscription).
//
// Elle change selon le rôle actif :
//  - visiteur      : Chercher / Déléguer / Pourquoi TaskD + S'inscrire / Se connecter
//  - délégueur     : Mes offres / Suivi de tâches / Historiques
//  - collaborateur : Chercher une tâche / Mes tests / Mon profil
// Les pastilles Messages / Notifications affichent les compteurs de GET /me.
// ============================================================

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ButtonLink } from "@/components/Button";
import { BellIcon, ChatIcon, CloseIcon, LogoutIcon, MenuIcon } from "@/components/Icons";
import { Logo } from "@/components/Logo";
import type { Role } from "@/lib/types";
import { useSession } from "@/lib/useSession";
import styles from "./SiteHeader.module.css";

type NavItem = { href: string; label: string };

const PUBLIC_NAV: NavItem[] = [
  { href: "/tasks", label: "Chercher une tâche" },
  { href: "/delegate", label: "Déléguer une tâche" },
  { href: "/#pourquoi", label: "Pourquoi TaskD" },
];

const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  delegator: [
    { href: "/dashboard/offers", label: "Mes offres" },
    { href: "/dashboard/tracking", label: "Suivi de tâches" },
    { href: "/dashboard/history", label: "Historiques" },
  ],
  collaborator: [
    { href: "/tasks", label: "Chercher une tâche" },
    { href: "/dashboard/tests", label: "Mes tests" },
    { href: "/profile", label: "Mon profil" },
  ],
};

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, role, ready, logout, switchRole } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const nav = user && role ? NAV_BY_ROLE[role] : PUBLIC_NAV;
  const otherRole: Role | null = user && role ? (user.roles.find((r) => r !== role) ?? null) : null;

  const isActive = (href: string) => !href.includes("#") && (pathname === href || pathname.startsWith(`${href}/`));

  function closeMenus() {
    setAccountOpen(false);
    setMenuOpen(false);
  }

  async function handleLogout() {
    closeMenus();
    await logout(); // POST /auth/logout, puis session vidée même si l'appel échoue
    router.push("/");
  }

  async function handleSwitch(next: Role) {
    closeMenus();
    try {
      await switchRole(next); // PATCH /auth/active-role
      router.push(next === "delegator" ? "/dashboard/offers" : "/tasks");
    } catch {
      /* ROLE_NOT_OWNED : le bouton n'est proposé que pour un rôle possédé */
    }
  }

  const initials = user ? `${user.first_name.charAt(0)}${user.last_name.charAt(0)}`.toUpperCase() || "?" : "";
  const unreadMessages = user?.unread_messages ?? 0;
  const unreadNotifications = user?.unread_notifications ?? 0;

  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <Logo />

        <div className={`${styles.collapsible} ${menuOpen ? styles.open : ""} ${ready ? "" : styles.hidden}`}>
          <nav aria-label="Navigation principale">
            <ul className={styles.nav}>
              {nav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={isActive(item.href) ? `${styles.link} ${styles.active}` : styles.link}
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
              {/* Messagerie et notifications : pas encore de route dans le contrat. */}
              <span className={styles.iconButton} title={`${unreadMessages} message(s) non lu(s)`}>
                <ChatIcon />
                <span className="sr-only">{unreadMessages} message(s) non lu(s)</span>
              </span>
              <span className={styles.iconButton} title={`${unreadNotifications} notification(s) non lue(s)`}>
                <BellIcon />
                <span className="sr-only">{unreadNotifications} notification(s) non lue(s)</span>
              </span>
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
                      {user.first_name} {user.last_name}
                    </p>
                    <p className={styles.userEmail}>{user.email}</p>
                    {otherRole && (
                      <button type="button" className={styles.switchRole} onClick={() => handleSwitch(otherRole)}>
                        Passer en {otherRole === "delegator" ? "délégueur" : "collaborateur"}
                      </button>
                    )}
                    <button type="button" className={styles.logout} onClick={handleLogout}>
                      <LogoutIcon size={18} /> Se déconnecter
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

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
