// ============================================================
// Stepper.tsx : les onglets d'étapes "Tâches · Pièces jointes ·
// Compétences · Tests" (maquette "MacBook Pro - 6").
//  - étape terminée : vert, avec une coche (on peut cliquer pour y revenir)
//  - étape en cours : vert clair
//  - étape à venir  : grisée
// ============================================================

import { CheckIcon } from "@/components/Icons";
import styles from "./Stepper.module.css";

type StepperProps = {
  steps: string[];
  current: number; // position de l'étape en cours (0 = la première)
  onSelect: (index: number) => void; // appelé quand on clique une étape terminée
};

export function Stepper({ steps, current, onSelect }: StepperProps) {
  return (
    // <ol> = liste numérotée : les lecteurs d'écran annoncent "étape 2 sur 4"
    <ol className={styles.stepper}>
      {steps.map((label, index) => {
        const state = index < current ? "done" : index === current ? "current" : "upcoming";
        return (
          <li key={label} className={`${styles.step} ${styles[state]}`}>
            <button
              type="button"
              className={styles.button}
              onClick={() => onSelect(index)}
              disabled={state !== "done"} // on ne saute pas une étape non remplie
              aria-current={state === "current" ? "step" : undefined}
            >
              {state !== "upcoming" && (
                <span className={styles.box} aria-hidden="true">
                  {state === "done" && <CheckIcon size={14} />}
                </span>
              )}
              {label}
              {state === "done" && <span className="sr-only"> (terminée)</span>}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
