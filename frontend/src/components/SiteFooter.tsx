// ============================================================
// SiteFooter.tsx : le pied de page bleu nuit, identique sur
// toutes les maquettes (logo, réseaux sociaux, 3 colonnes de liens).
// Les pages "À propos", "Termes"… n'existent pas encore : les liens
// pointent vers "#" en attendant leur contenu.
// ============================================================

import { FacebookIcon, LinkedInIcon, TwitterIcon } from "@/components/Icons";
import { Logo } from "@/components/Logo";
import styles from "./SiteFooter.module.css";

// Les colonnes sont décrites par des données : ajouter un lien = ajouter une ligne ici.
const COLUMNS = [
  {
    title: "A propos",
    links: ["Qui sommes nous", "Ce que nous proposons", "Fonctionnement", "Nouveauté"],
  },
  {
    title: "Termes",
    links: ["Confidentialité et sécurité", "Conditions d'utilisations", "Informations supplémentaires", "Devis d'échange"],
  },
  {
    title: "Partenaires",
    links: ["MTN", "Google", "Alibaba", "Amazone"],
  },
];

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.top}`}>
        <div className={styles.brand}>
          <Logo light height={42} />
          <p className={styles.follow}>Suivez nous sur:</p>
          <div className={styles.socials}>
            <a href="#" aria-label="Facebook">
              <FacebookIcon />
            </a>
            <a href="#" aria-label="LinkedIn">
              <LinkedInIcon />
            </a>
            <a href="#" aria-label="Twitter">
              <TwitterIcon />
            </a>
          </div>
        </div>

        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title} className={styles.column}>
            <h2 className={styles.columnTitle}>{column.title}</h2>
            <ul>
              {column.links.map((label) => (
                <li key={label}>
                  <a href="#">{label}</a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="container">
        <p className={styles.copyright}>Student, Copyright 2022 - Tout droits réservés</p>
      </div>
    </footer>
  );
}
