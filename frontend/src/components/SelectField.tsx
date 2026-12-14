// ============================================================
// SelectField.tsx : comme TextField, mais pour une liste déroulante
// (<select>). Il réutilise les mêmes styles.
// ============================================================

import type { SelectHTMLAttributes } from "react";
import styles from "./TextField.module.css";

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  name: string;
  error?: string;
  options: { value: string; label: string }[];
  placeholder?: string; // première option vide, ex. "Choisir…"
};

export function SelectField({ label, name, error, options, placeholder, ...selectProps }: SelectFieldProps) {
  const errorId = `${name}-error`;
  return (
    <div className={styles.field}>
      <label htmlFor={name} className={styles.label}>
        {label}
      </label>
      <select
        id={name}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={error ? `${styles.input} ${styles.inputInvalid}` : styles.input}
        {...selectProps}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
