"use client";
// ============================================================
// SkillsStep.tsx : étape 3 "Compétences" (PATCH /tasks/{task_id}).
//  - compétences : choisies dans le référentiel GET /skills (1 à 8),
//    car l'API attend des identifiants (skill_ids), pas du texte libre ;
//  - niveau requis, budget de la tâche (XOF) et nombre de places.
// ============================================================

import { useState, type ReactNode } from "react";
import { SelectField } from "@/components/SelectField";
import { CloseIcon, PlusIcon } from "@/components/Icons";
import { TextField } from "@/components/TextField";
import { api } from "@/lib/api";
import { LEVEL_LABELS } from "@/lib/format";
import type { Level, Skill } from "@/lib/types";
import { useApi } from "@/lib/useApi";
import styles from "./wizard.module.css";

export const MAX_SKILLS = 8;

export type SkillsValues = {
  skills: Skill[];
  level: Level | "";
  budgetMin: string;
  budgetMax: string;
  places: string;
};

export type SkillsErrors = Partial<Record<keyof SkillsValues, string>>;

type SkillsStepProps = {
  values: SkillsValues;
  // Fonction de mise à jour : deux clics rapides partent chacun de l'état à jour.
  onChange: (update: (previous: SkillsValues) => SkillsValues) => void;
  errors: SkillsErrors;
  nav: ReactNode;
};

const normalize = (text: string) => text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const loadSkills = () => api.listSkills();

export function SkillsStep({ values, onChange, errors, nav }: SkillsStepProps) {
  const { data: allSkills, error: loadError } = useApi(loadSkills);
  const [filter, setFilter] = useState("");

  const chosen = new Set(values.skills.map((s) => s.id));
  const f = normalize(filter.trim());
  const suggestions = (allSkills ?? []).filter((s) => !chosen.has(s.id) && normalize(s.name).includes(f)).slice(0, 20);

  function add(skill: Skill) {
    onChange((prev) =>
      prev.skills.length >= MAX_SKILLS || prev.skills.some((s) => s.id === skill.id)
        ? prev
        : { ...prev, skills: [...prev.skills, skill] },
    );
  }

  return (
    <>
      <div className={`${styles.left} ${styles.leftCard}`}>
        <TextField
          label="Compétence recherchée"
          name="skill-filter"
          placeholder="Filtrer la liste, ex. Graphisme"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          error={errors.skills}
        />

        <p className={styles.subheading}>Référentiel des compétences</p>
        {loadError && <p className={styles.fieldError}>{loadError}</p>}
        {!loadError && !allSkills && <p className={styles.empty}>Chargement…</p>}
        {allSkills && suggestions.length === 0 && <p className={styles.empty}>Aucune compétence ne correspond.</p>}
        <ul className={styles.chips}>
          {suggestions.map((skill) => (
            <li key={skill.id}>
              <button
                type="button"
                className={styles.chip}
                onClick={() => add(skill)}
                disabled={values.skills.length >= MAX_SKILLS}
              >
                <PlusIcon size={14} /> {skill.name}
              </button>
            </li>
          ))}
        </ul>

        <SelectField
          label="Niveau requis"
          name="required_level"
          placeholder="Choisir un niveau…"
          value={values.level}
          onChange={(event) => onChange((prev) => ({ ...prev, level: event.target.value as Level | "" }))}
          options={Object.entries(LEVEL_LABELS).map(([value, label]) => ({ value, label }))}
          error={errors.level}
        />
        <TextField
          label="Budget minimum de la tâche (XOF)"
          name="task-budget-min"
          inputMode="numeric"
          value={values.budgetMin}
          onChange={(event) => onChange((prev) => ({ ...prev, budgetMin: event.target.value }))}
          error={errors.budgetMin}
        />
        <TextField
          label="Budget maximum de la tâche (XOF)"
          name="task-budget-max"
          inputMode="numeric"
          value={values.budgetMax}
          onChange={(event) => onChange((prev) => ({ ...prev, budgetMax: event.target.value }))}
          error={errors.budgetMax}
        />
        <TextField
          label="Nombre de places (collaborateurs à retenir)"
          name="places_count"
          type="number"
          min={1}
          value={values.places}
          onChange={(event) => onChange((prev) => ({ ...prev, places: event.target.value }))}
          error={errors.places}
        />
      </div>

      <div className={styles.right}>
        <p className={styles.subheading}>
          Compétences choisies ({values.skills.length}/{MAX_SKILLS})
        </p>
        {values.skills.length === 0 ? (
          <p className={styles.empty}>Ajoutez au moins une compétence pour trouver le bon collaborateur.</p>
        ) : (
          <ul className={styles.chips}>
            {values.skills.map((skill) => (
              <li key={skill.id}>
                <span className={`${styles.chip} ${styles.chipSelected}`}>
                  {skill.name}
                  <button
                    type="button"
                    onClick={() => onChange((prev) => ({ ...prev, skills: prev.skills.filter((s) => s.id !== skill.id) }))}
                    aria-label={`Retirer ${skill.name}`}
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
