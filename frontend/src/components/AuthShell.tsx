// ============================================================
// AuthShell.tsx : le "cadre" commun aux pages de connexion et d'inscription.
//   - à gauche  : lien Retour, titre, sous-titre, illustration
//   - à droite  : une carte blanche qui contient le formulaire (children)
// Les pages /login et /register ne font que lui passer des textes différents.
// ============================================================

// next/image : comme <img>, mais Next redimensionne et optimise l'image automatiquement.
import Image from "next/image";
// next/link : comme <a href>, mais change de page sans tout recharger.
import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./AuthShell.module.css";

type AuthShellProps = {
  title: string;
  subtitle: string;
  imageSrc: string; // chemin de l'image, ex. "/illustrations/connexion.png" (dossier public/)
  imageAlt: string; // description de l'image pour les personnes qui ne la voient pas
  children: ReactNode; // ce qui est écrit entre <AuthShell> et </AuthShell> : le formulaire
};

export function AuthShell({ title, subtitle, imageSrc, imageAlt, children }: AuthShellProps) {
  return (
    // <main> = le contenu principal de la page (bonne pratique HTML).
    <main className={styles.page}>
      {/* La grille : 1 colonne sur mobile, 2 colonnes sur grand écran (voir le CSS). */}
      <div className={styles.grid}>
        {/* Colonne de gauche */}
        <section className={styles.intro}>
          <Link href="/" className={styles.backLink}>
            {/* aria-hidden : la flèche est décorative, les lecteurs d'écran l'ignorent. */}
            <span aria-hidden="true">←</span> Retour
          </Link>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.subtitle}>{subtitle}</p>
          {/* width/height = taille d'origine de l'image : Next réserve la place
              avant le chargement, pour que la page ne "saute" pas.
              priority = charger cette image en premier (elle est visible tout de suite). */}
          <Image
            src={imageSrc}
            alt={imageAlt}
            width={480}
            height={620}
            priority
            className={styles.illustration}
          />
        </section>

        {/* Colonne de droite : la carte blanche avec le formulaire */}
        <section className={styles.card}>{children}</section>
      </div>
    </main>
  );
}
