// ============================================================
// Button.tsx : les boutons du site, réutilisables partout.
// Utilisation :
//   <Button type="submit">Se connecter</Button>                 (bleu, par défaut)
//   <Button variant="outline" onClick={...}>Précédent</Button>  (contour bleu)
//   <ButtonLink href="/register">S'inscrire</ButtonLink>        (un lien qui a l'air d'un bouton)
// ============================================================

// ButtonHTMLAttributes<HTMLButtonElement> = la liste de TOUS les attributs
// qu'un <button> HTML accepte (type, onClick, disabled, children…).
// On la réutilise pour ne pas avoir à les redéclarer un par un.
import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps } from "react";
// Un fichier ".module.css" donne un objet `styles` : styles.button contient
// un nom de classe unique généré par Next (ex. "Button_button__a1b2c").
import styles from "./Button.module.css";

// Les styles disponibles, relevés sur les maquettes :
//  - primary : bleu plein ("Se connecter", "Suivant")
//  - secondary : bleu pétrole plein ("Nouveau quiz", "Ajouter une offre")
//  - outline : fond blanc, contour bleu ("Précédent", "Refuser")
//  - ghost : fond transparent, contour foncé ("S'inscrire" dans le menu)
//  - ghostLight : contour blanc, pour poser sur une photo sombre
export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "ghostLight";

type StyleProps = {
  variant?: ButtonVariant;
  size?: "md" | "sm";
  fullWidth?: boolean; // le bouton prend toute la largeur disponible
};

// Construit la liste des classes CSS à partir des options choisies.
// .filter(Boolean) retire les valeurs vides (false, undefined).
function buttonClass({ variant = "primary", size = "md", fullWidth }: StyleProps, extra?: string) {
  return [styles.button, styles[variant], size === "sm" && styles.small, fullWidth && styles.fullWidth, extra]
    .filter(Boolean)
    .join(" ");
}

export function Button({
  variant,
  size,
  fullWidth,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & StyleProps) {
  // {...props} recopie tous les attributs reçus sur le <button> :
  // <Button type="submit" disabled> devient <button type="submit" disabled>.
  return <button {...props} className={buttonClass({ variant, size, fullWidth }, className)} />;
}

// Même apparence, mais c'est un lien <Link> (changement de page).
export function ButtonLink({
  variant,
  size,
  fullWidth,
  className,
  ...props
}: ComponentProps<typeof Link> & StyleProps) {
  return <Link {...props} className={buttonClass({ variant, size, fullWidth }, className)} />;
}
