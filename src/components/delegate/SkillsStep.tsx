"use client";
// ============================================================
// SkillsStep.tsx : étape "Compétences".
// Le client tape une compétence (Entrée ou bouton "Ajouter") ou
// clique une suggestion. Les compétences choisies s'affichent à droite
// sous forme d'étiquettes qu'on peut retirer.
// ============================================================

import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { CloseIcon, PlusIcon } from "@/components/Icons";
import { TextField } from "@/components/TextField";
import styles from "./wizard.module.css";

const SUGGESTIONS = [
  "Conception de site Web",
  "Rédaction",
  "Traduction",
  "Saisie de données",
  "Graphisme",
  "Comptabilité",
  "Excel",
  "Cybersécurité",
  "Marketing digital",
  "Montage vidéo",
];

type SkillsStepProps = {
  skills: string[];
  // On reçoit une fonction qui transforme l'ancienne liste en nouvelle liste
  // (et non la nouvelle liste toute faite) : ainsi deux clics très rapides
  // partent chacun de la liste à jour et aucun ajout n'est perdu.
  onChange: (update: (previous: string[]) => string[]) => void;
  error?: string;
  nav: ReactNode;
};

export function SkillsStep({ skills, onChange, error, nav }: SkillsStepProps) {
  const [draft, setDraft] = useState(""); // ce qui est en train d'être tapé

  function add(skill: string) {
    const clean = skill.trim();
    if (clean === "") return;
    onChange((previous) =>
      // On ignore les doublons, sans tenir compte des majuscules.
      previous.some((s) => s.toLowerCase() === clean.toLowerCase()) ? previous : [...previous, clean],
    );
  }

  // Ce petit formulaire est dans le grand : on empêche l'envoi de la page.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    add(draft);
    setDraft("");
  }

  return (
    <>
      <div className={`${styles.left} ${styles.leftCard}`}>
        <form onSubmit={handleSubmit} className={styles.inlineForm}>
          <TextField
            label="Compétence recherchée"
            name="skill"
            placeholder="ex. Conception de site Web"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            error={error}
          />
          <Button type="submit" size="sm" variant="outline">
            <PlusIcon size={18} /> Ajouter
          </Button>
        </form>

        <p className={styles.subheading}>Suggestions</p>
        <ul className={styles.chips}>
          {SUGGESTIONS.filter((s) => !skills.includes(s)).map((suggestion) => (
            <li key={suggestion}>
              <button type="button" className={styles.chip} onClick={() => add(suggestion)}>
                <PlusIcon size={14} /> {suggestion}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.right}>
        <p className={styles.subheading}>Compétences choisies ({skills.length})</p>
        {skills.length === 0 ? (
          <p className={styles.empty}>Ajoutez au moins une compétence pour trouver le bon collaborateur.</p>
        ) : (
          <ul className={styles.chips}>
            {skills.map((skill) => (
              <li key={skill}>
                <span className={`${styles.chip} ${styles.chipSelected}`}>
                  {skill}
                  <button
                    type="button"
                    onClick={() => onChange((previous) => previous.filter((s) => s !== skill))}
                    aria-label={`Retirer ${skill}`}
                  >
                    <CloseIcon size={14} />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
        {nav}
      </div>
    </>
  );
}
