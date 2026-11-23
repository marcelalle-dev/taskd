// ============================================================
// TextAreaField.tsx : comme TextField, mais pour un texte sur
// plusieurs lignes (<textarea>). Il réutilise les mêmes styles.
// ============================================================

import type { TextareaHTMLAttributes } from "react";
import styles from "./TextField.module.css";

type TextAreaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  name: string;
  error?: string;
};

export function TextAreaField({ label, name, error, ...textareaProps }: TextAreaFieldProps) {
  const errorId = `${name}-error`;
  return (
    <div className={styles.field}>
      <label htmlFor={name} className={styles.label}>
        {label}
      </label>
      <textarea
        id={name}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        // deux classes : l'apparence des champs + les réglages propres au textarea
        className={`${styles.input} ${styles.textarea} ${error ? styles.inputInvalid : ""}`}
        {...textareaProps}
      />
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
