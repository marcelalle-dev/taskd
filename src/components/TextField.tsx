// ============================================================
// TextField.tsx : un champ de formulaire complet :
//   étiquette (<label>) + zone de saisie (<input>) + message d'erreur éventuel.
// Utilisation : <TextField label="Email" name="email" value={...} onChange={...} error={...} />
// ============================================================

import type { InputHTMLAttributes } from "react";
import styles from "./TextField.module.css";

// Les propriétés (props) acceptées par TextField :
//   - tous les attributs d'un <input> HTML (type, placeholder, value, onChange…)
//   - PLUS nos trois propriétés à nous : label, name et error.
// Le "&" veut dire "les deux à la fois".
type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string; // texte affiché au-dessus du champ
  name: string; // identifiant du champ, ex. "email" (obligatoire : il sert de clé partout)
  error?: string; // message d'erreur ; le "?" signifie "facultatif"
};

// On "déstructure" les props : on sort label, name et error,
// et tout le reste va dans `inputProps` (destiné à l'<input>).
export function TextField({ label, name, error, ...inputProps }: TextFieldProps) {
  // id du message d'erreur, ex. "email-error". Utilisé pour l'accessibilité plus bas.
  const errorId = `${name}-error`;

  return (
    <div className={styles.field}>
      {/* htmlFor relie l'étiquette à l'input qui a le même id :
          cliquer sur le texte met le curseur dans le champ. */}
      <label htmlFor={name} className={styles.label}>
        {label}
      </label>

      <input
        id={name}
        name={name}
        // Ces deux attributs "aria" aident les lecteurs d'écran :
        // le champ est marqué invalide et relié à son message d'erreur.
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        // Si erreur : deux classes (bordure rouge en plus). Sinon : une seule.
        className={error ? `${styles.input} ${styles.inputInvalid}` : styles.input}
        {...inputProps}
      />

      {/* "error && (...)" = n'affiche le paragraphe QUE si error n'est pas vide. */}
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
