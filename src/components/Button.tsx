// ============================================================
// Button.tsx : le bouton bleu du site, réutilisable partout.
// Utilisation : <Button type="submit">Se connecter</Button>
// ============================================================

// ButtonHTMLAttributes<HTMLButtonElement> = la liste de TOUS les attributs
// qu'un <button> HTML accepte (type, onClick, disabled, children…).
// On la réutilise pour ne pas avoir à les redéclarer un par un.
import type { ButtonHTMLAttributes } from "react";
// Un fichier ".module.css" donne un objet `styles` : styles.button contient
// un nom de classe unique généré par Next (ex. "Button_button__a1b2c").
import styles from "./Button.module.css";

export function Button(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  // {...props} recopie tous les attributs reçus sur le <button> :
  // <Button type="submit" disabled> devient <button type="submit" disabled>.
  // className est placé APRÈS pour imposer notre style.
  return <button {...props} className={styles.button} />;
}
