"use client";
// ============================================================
// TaskWizard.tsx : l'assistant de création d'une tâche, en 4 étapes :
//   1. Tâches        : titre, description, date limite
//   2. Pièces jointes: fichiers utiles au collaborateur
//   3. Compétences   : ce qu'on attend du collaborateur
//   4. Tests         : petit quiz facultatif pour les postulants
// À la fin, la tâche est enregistrée dans l'offre et la fenêtre
// "Félicitation" (maquette UPDATE.png) propose la suite.
//
// Toutes les données restent ici, dans l'état de ce composant :
// on peut aller et venir entre les étapes sans rien perdre.
// ============================================================

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ChangeEvent } from "react";
import { Button } from "@/components/Button";
import { InfoModal, MedalIllustration } from "@/components/Modal";
import { TextAreaField } from "@/components/TextAreaField";
import { TextField } from "@/components/TextField";
import { api, errorMessage } from "@/lib/api";
import { formatBudget } from "@/lib/format";
import type { Offer, Question } from "@/lib/types";
import { validateTask, type TaskErrors, type TaskValues } from "@/lib/validation";
import { AttachmentsStep } from "./AttachmentsStep";
import { QuestionsStep } from "./QuestionsStep";
import { SkillsStep } from "./SkillsStep";
import { Stepper } from "./Stepper";
import { useUploads } from "./useUploads";
import styles from "./wizard.module.css";

const STEPS = ["Tâches", "Pièces jointes", "Compétences", "Tests"];

// Le grand titre change à chaque étape.
const TITLES = [
  "Décrivez la tâche à confier à votre collaborateur",
  "Faites parvenir des pièces jointes nécessaires à votre collaborateur",
  "Précisez les compétences attendues",
  "Préparez un petit test pour vos postulants",
];

const EMPTY_TASK: TaskValues = { title: "", description: "", deadline: "" };

export function TaskWizard({ offerId }: { offerId: string }) {
  const router = useRouter();

  // L'offre à laquelle on ajoute la tâche : undefined = en chargement, null = introuvable.
  const [offer, setOffer] = useState<Offer | null | undefined>(undefined);
  const [step, setStep] = useState(0);
  const [task, setTask] = useState<TaskValues>(EMPTY_TASK);
  const [taskErrors, setTaskErrors] = useState<TaskErrors>({});
  const uploads = useUploads();
  const [skills, setSkills] = useState<string[]>([]);
  const [skillsError, setSkillsError] = useState<string | undefined>();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [stepError, setStepError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [doneOpen, setDoneOpen] = useState(false);

  // Chargement de l'offre au premier affichage (et si l'id change).
  useEffect(() => {
    let cancelled = false; // évite de mettre à jour un composant déjà quitté
    api
      .getOffer(offerId)
      .then((found) => !cancelled && setOffer(found))
      .catch(() => !cancelled && setOffer(null));
    return () => {
      cancelled = true;
    };
  }, [offerId]);

  function handleTaskChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value } = event.target;
    setTask({ ...task, [name]: value });
    setTaskErrors({ ...taskErrors, [name]: undefined });
  }

  function goTo(index: number) {
    setStepError(null);
    setStep(index);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // "Suivant" : on vérifie l'étape en cours avant d'avancer.
  async function handleNext() {
    if (step === 0) {
      const errors = validateTask(task);
      setTaskErrors(errors);
      if (Object.keys(errors).length > 0) return;
    }
    if (step === 1 && uploads.uploading) {
      setStepError("Patientez jusqu'à la fin de l'envoi des fichiers.");
      return;
    }
    if (step === 2 && skills.length === 0) {
      setSkillsError("Ajoutez au moins une compétence.");
      return;
    }
    if (step < STEPS.length - 1) {
      goTo(step + 1);
      return;
    }
    // Dernière étape : on enregistre la tâche.
    setSaving(true);
    setStepError(null);
    try {
      await api.addTask(offerId, {
        title: task.title.trim(),
        description: task.description.trim(),
        deadline: task.deadline,
        attachments: uploads.attachments,
        skills,
        questions,
      });
      setDoneOpen(true);
    } catch (error) {
      setStepError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  // "Ajouter une tâche" dans la fenêtre Félicitation : on repart d'un assistant vide.
  function startAnotherTask() {
    setTask(EMPTY_TASK);
    setTaskErrors({});
    uploads.reset();
    setSkills([]);
    setQuestions([]);
    setDoneOpen(false);
    goTo(0);
  }

  if (offer === undefined) {
    return <p className={styles.status}>Chargement de l&apos;offre…</p>;
  }

  if (offer === null) {
    return (
      <div className={styles.status}>
        <p>Cette offre est introuvable.</p>
        <Link href="/delegate" className={styles.link}>
          Créer une nouvelle offre
        </Link>
      </div>
    );
  }

  // Les boutons du bas, identiques à chaque étape (maquette : Précédent / Suivant).
  const nav = (
    <div className={styles.navArea}>
      {stepError && (
        <p role="alert" className={styles.fieldError}>
          {stepError}
        </p>
      )}
      <div className={styles.nav}>
        {step === 0 ? (
          <Button type="button" variant="outline" fullWidth onClick={() => router.push("/dashboard/offers")}>
            Annuler
          </Button>
        ) : (
          <Button type="button" variant="outline" fullWidth onClick={() => goTo(step - 1)}>
            Précédent
          </Button>
        )}
        <Button type="button" fullWidth onClick={handleNext} disabled={saving}>
          {step === STEPS.length - 1 ? (saving ? "Publication…" : "Publier la tâche") : "Suivant"}
        </Button>
      </div>
    </div>
  );

  return (
    <div className={`container ${styles.page}`}>
      <p className={styles.offerName}>
        Offre : <strong>{offer.name}</strong> · {formatBudget(offer.budgetMin, offer.budgetMax, offer.currency)}
      </p>
      <h1 className={styles.title}>{TITLES[step]}</h1>

      <Stepper steps={STEPS} current={step} onSelect={goTo} />

      <section className={styles.panel} aria-label={`Étape ${step + 1} sur ${STEPS.length} : ${STEPS[step]}`}>
        {step === 0 && (
          <>
            <div className={`${styles.left} ${styles.leftCard}`}>
              {/* onSubmit : la touche Entrée dans un champ équivaut à "Suivant" */}
              <form
                className={styles.taskForm}
                noValidate
                onSubmit={(event) => {
                  event.preventDefault();
                  handleNext();
                }}
              >
                <TextField
                  label="Titre de la tâche"
                  name="title"
                  placeholder="ex. Maquette de la page d'accueil"
                  value={task.title}
                  onChange={handleTaskChange}
                  error={taskErrors.title}
                />
                <TextAreaField
                  label="Description"
                  name="description"
                  placeholder="Expliquez ce qui est attendu, le résultat à livrer, les contraintes…"
                  value={task.description}
                  onChange={handleTaskChange}
                  error={taskErrors.description}
                />
                <TextField
                  label="Date limite"
                  name="deadline"
                  type="date"
                  // min : le calendrier ne propose pas de date passée
                  min={new Date().toISOString().slice(0, 10)}
                  value={task.deadline}
                  onChange={handleTaskChange}
                  error={taskErrors.deadline}
                />
              </form>
            </div>
            <div className={styles.right}>
              <p className={styles.subheading}>Votre offre</p>
              <dl className={styles.summary}>
                <div>
                  <dt>Nom</dt>
                  <dd>{offer.name}</dd>
                </div>
                <div>
                  <dt>Budget général</dt>
                  <dd>{formatBudget(offer.budgetMin, offer.budgetMax, offer.currency)}</dd>
                </div>
                <div>
                  <dt>Tâches déjà associées</dt>
                  <dd>{offer.tasks.length}</dd>
                </div>
              </dl>
              {nav}
            </div>
          </>
        )}

        {step === 1 && <AttachmentsStep uploads={uploads} nav={nav} />}

        {step === 2 && (
          <SkillsStep
            skills={skills}
            onChange={(update) => {
              setSkills(update); // setSkills accepte directement une fonction de mise à jour
              setSkillsError(undefined);
            }}
            error={skillsError}
            nav={nav}
          />
        )}

        {step === 3 && <QuestionsStep questions={questions} onChange={setQuestions} nav={nav} />}
      </section>

      <InfoModal
        open={doneOpen}
        onClose={() => router.push("/dashboard/offers")}
        illustration={<MedalIllustration />}
        title="Félicitation"
        text="Vous venez de créer une tâche. Continuer à optimiser votre travail en créant encore plus de tâche"
      >
        <Button fullWidth onClick={startAnotherTask}>
          Ajouter une tâche
        </Button>
        <Button fullWidth variant="secondary" onClick={() => router.push("/delegate")}>
          Ajouter une offre
        </Button>
        <Button fullWidth variant="outline" onClick={() => router.push("/dashboard/offers")}>
          Plus tard
        </Button>
      </InfoModal>
    </div>
  );
}
