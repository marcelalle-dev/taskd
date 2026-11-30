"use client";
// ============================================================
// TaskWizard.tsx : l'assistant de création d'une tâche, en 4 étapes.
// Chaque "Suivant" enregistre l'étape auprès de l'API (contrat OpenAPI) :
//   1. Tâches         : POST /offers/{offer_id}/tasks (brouillon), puis
//                       PATCH /tasks/{task_id} si on revient modifier
//   2. Pièces jointes : POST /tasks/{task_id}/attachments (au fil de l'ajout)
//   3. Compétences    : PATCH /tasks/{task_id} (skill_ids, niveau, budget, places)
//   4. Tests          : PUT /tasks/{task_id}/quiz (facultatif)
//   "Publier"         : POST /tasks/{task_id}/publish
// Puis la fenêtre "Félicitation" propose la suite.
//
// /delegate/<offre>?task=<id> reprend une tâche restée en brouillon.
// ============================================================

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, type ChangeEvent } from "react";
import { Button } from "@/components/Button";
import { InfoModal, MedalIllustration } from "@/components/Modal";
import { TextAreaField } from "@/components/TextAreaField";
import { TextField } from "@/components/TextField";
import { api, errorMessage, fieldErrors } from "@/lib/api";
import { dateInputToIso, formatMoney, isoToDateInput, tomorrowDateInput } from "@/lib/format";
import type { Offer, Quiz, Task } from "@/lib/types";
import { useApi } from "@/lib/useApi";
import { parseAmount, validateBudget, validateTask, type TaskErrors, type TaskValues } from "@/lib/validation";
import { AttachmentsStep } from "./AttachmentsStep";
import { MAX_SKILLS, SkillsStep, type SkillsErrors, type SkillsValues } from "./SkillsStep";
import { QuestionsStep, type QuestionDraft } from "./QuestionsStep";
import { Stepper } from "./Stepper";
import { useUploads } from "./useUploads";
import styles from "./wizard.module.css";

const STEPS = ["Tâches", "Pièces jointes", "Compétences", "Tests"];

const TITLES = [
  "Décrivez la tâche à confier à votre collaborateur",
  "Faites parvenir des pièces jointes nécessaires à votre collaborateur",
  "Précisez les compétences attendues",
  "Préparez un petit test pour vos postulants",
];

type Loaded = { offer: Offer; draft: Task | null; quiz: Quiz | null };

// Charge l'offre, et la tâche en brouillon (avec son quiz) si on la reprend.
async function loadWizard(offerId: string, draftTaskId?: string): Promise<Loaded> {
  const offer = await api.getOffer(offerId);
  if (!draftTaskId) return { offer, draft: null, quiz: null };
  const draft = await api.getTask(draftTaskId);
  const quiz = draft.has_quiz ? await api.getQuiz(draftTaskId).catch(() => null) : null;
  return { offer, draft, quiz };
}

export function TaskWizard({ offerId, draftTaskId }: { offerId: string; draftTaskId?: string }) {
  const load = useCallback(() => loadWizard(offerId, draftTaskId), [offerId, draftTaskId]);
  const { data, error } = useApi(load);

  if (error) {
    return (
      <div className={styles.status}>
        <p>{error}</p>
        <Link href="/dashboard/offers" className={styles.link}>
          Retour à mes offres
        </Link>
      </div>
    );
  }
  if (!data) return <p className={styles.status}>Chargement de l&apos;offre…</p>;
  return <WizardBody {...data} />;
}

function WizardBody({ offer, draft, quiz }: Loaded) {
  const router = useRouter();
  const tomorrow = tomorrowDateInput();

  const [taskId, setTaskId] = useState<string | null>(draft?.id ?? null);
  const [step, setStep] = useState(0);
  const [task, setTask] = useState<TaskValues>({
    name: draft?.name ?? "",
    description: draft?.description ?? "",
    deadline: isoToDateInput(draft?.deadline),
  });
  const [taskErrors, setTaskErrors] = useState<TaskErrors>({});
  const uploads = useUploads(taskId, draft?.attachments ?? []);
  // Étape 3 : budget de la tâche pré-rempli avec celui de l'offre.
  const [skills, setSkills] = useState<SkillsValues>({
    skills: draft?.skills ?? [],
    level: draft?.required_level ?? "",
    budgetMin: String(draft?.budget?.min ?? offer.budget.min),
    budgetMax: String(draft?.budget?.max ?? offer.budget.max),
    places: String(draft?.places_count ?? 1),
  });
  const [skillsErrors, setSkillsErrors] = useState<SkillsErrors>({});
  const [quizTitle, setQuizTitle] = useState(quiz?.title ?? "");
  const [questions, setQuestions] = useState<QuestionDraft[]>(
    (quiz?.questions ?? []).map((q, i) => ({ ...q, localId: `saved-${i}` })),
  );
  const quizLocked = quiz?.locked ?? false;
  const [stepError, setStepError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [doneOpen, setDoneOpen] = useState(false);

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

  // --- Étape 1 : créer ou mettre à jour la tâche (brouillon) ---
  async function saveStep1(): Promise<boolean> {
    const errors = validateTask(task, tomorrow);
    setTaskErrors(errors);
    if (Object.keys(errors).length > 0) return false;
    const payload = { name: task.name.trim(), description: task.description.trim(), deadline: dateInputToIso(task.deadline) };
    try {
      if (taskId) await api.updateTask(taskId, payload);
      else setTaskId((await api.createTask(offer.id, payload)).id);
      return true;
    } catch (error) {
      setTaskErrors(fieldErrors(error) as TaskErrors); // 422 : erreurs par champ
      setStepError(errorMessage(error)); // 409 : nom déjà utilisé dans l'offre, etc.
      return false;
    }
  }

  // --- Étape 3 : compétences, niveau, budget, places ---
  async function saveStep3(): Promise<boolean> {
    const errors: SkillsErrors = {};
    if (skills.skills.length < 1 || skills.skills.length > MAX_SKILLS) errors.skills = "Choisissez entre 1 et 8 compétences.";
    if (!skills.level) errors.level = "Choisissez le niveau requis.";
    const budget = validateBudget(skills.budgetMin, skills.budgetMax);
    if (budget.min) errors.budgetMin = budget.min;
    if (budget.max) errors.budgetMax = budget.max;
    const places = Number(skills.places);
    if (!Number.isInteger(places) || places < 1) errors.places = "Au moins une place.";
    setSkillsErrors(errors);
    if (Object.keys(errors).length > 0 || !taskId || !skills.level) return false;
    try {
      await api.updateTask(taskId, {
        skill_ids: skills.skills.map((s) => s.id),
        required_level: skills.level,
        budget: { currency: "XOF", min: parseAmount(skills.budgetMin), max: parseAmount(skills.budgetMax) },
        places_count: places,
      });
      return true;
    } catch (error) {
      setStepError(errorMessage(error));
      return false;
    }
  }

  // --- Étape 4 + publication ---
  async function saveQuizAndPublish(): Promise<boolean> {
    if (!taskId) return false;
    if (questions.length > 0 && !quizLocked) {
      const total = questions.reduce((sum, q) => sum + (q.duration_seconds ?? 60), 0);
      if (quizTitle.trim() === "") {
        setStepError("Donnez un titre au test.");
        return false;
      }
      if (total < 60 || total > 3600) {
        setStepError("La durée totale du test doit être comprise entre 60 et 3600 secondes.");
        return false;
      }
      try {
        await api.saveQuiz(taskId, {
          title: quizTitle.trim(),
          questions: questions.map((q) => ({ statement: q.statement, duration_seconds: q.duration_seconds, options: q.options })),
        });
      } catch (error) {
        setStepError(errorMessage(error)); // ex. QUIZ_LOCKED
        return false;
      }
    }
    try {
      await api.publishTask(taskId);
      return true;
    } catch (error) {
      // 422 : nom, description, deadline, compétences, niveau ou budget manquant.
      setStepError(errorMessage(error));
      return false;
    }
  }

  async function handleNext() {
    setStepError(null);
    if (step === 1 && uploads.uploading) {
      setStepError("Patientez jusqu'à la fin de l'envoi des fichiers.");
      return;
    }
    setSaving(true);
    let ok = true;
    if (step === 0) ok = await saveStep1();
    if (step === 2) ok = await saveStep3();
    if (step === STEPS.length - 1) {
      ok = await saveQuizAndPublish();
      if (ok) setDoneOpen(true);
    }
    setSaving(false);
    if (ok && step < STEPS.length - 1) goTo(step + 1);
  }

  const nav = (
    <div className={styles.navArea}>
      {stepError && (
        <p role="alert" className={styles.fieldError}>
          {stepError}
        </p>
      )}
      <div className={styles.nav}>
        {step === 0 ? (
          <Button type="button" variant="outline" fullWidth onClick={() => router.push(`/dashboard/offers/${offer.id}`)}>
            Annuler
          </Button>
        ) : (
          <Button type="button" variant="outline" fullWidth onClick={() => goTo(step - 1)}>
            Précédent
          </Button>
        )}
        <Button type="button" fullWidth onClick={handleNext} disabled={saving}>
          {step === STEPS.length - 1 ? (saving ? "Publication…" : "Publier la tâche") : saving ? "Enregistrement…" : "Suivant"}
        </Button>
      </div>
    </div>
  );

  return (
    <div className={`container ${styles.page}`}>
      <p className={styles.offerName}>
        Offre : <strong>{offer.name}</strong> · {formatMoney(offer.budget)}
      </p>
      <h1 className={styles.title}>{TITLES[step]}</h1>

      <Stepper steps={STEPS} current={step} onSelect={goTo} />

      <section className={styles.panel} aria-label={`Étape ${step + 1} sur ${STEPS.length} : ${STEPS[step]}`}>
        {step === 0 && (
          <>
            <div className={`${styles.left} ${styles.leftCard}`}>
              <form
                className={styles.taskForm}
                noValidate
                onSubmit={(event) => {
                  event.preventDefault();
                  handleNext();
                }}
              >
                <TextField
                  label="Titre de la tâche (5 à 120 caractères)"
                  name="name"
                  placeholder="ex. Maquette de la page d'accueil"
                  value={task.name}
                  onChange={handleTaskChange}
                  error={taskErrors.name}
                />
                <TextAreaField
                  label="Description (30 caractères minimum)"
                  name="description"
                  placeholder="Expliquez ce qui est attendu, le résultat à livrer, les contraintes…"
                  value={task.description}
                  onChange={handleTaskChange}
                  error={taskErrors.description}
                />
                <TextField
                  label="Date limite (au plus tôt demain)"
                  name="deadline"
                  type="date"
                  min={tomorrow}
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
                  <dd>{formatMoney(offer.budget)}</dd>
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
            values={skills}
            onChange={(update) => {
              setSkills(update);
              setSkillsErrors({});
            }}
            errors={skillsErrors}
            nav={nav}
          />
        )}

        {step === 3 && (
          <QuestionsStep
            title={quizTitle}
            onTitleChange={setQuizTitle}
            questions={questions}
            onChange={setQuestions}
            locked={quizLocked}
            nav={nav}
          />
        )}
      </section>

      <InfoModal
        open={doneOpen}
        onClose={() => router.push(`/dashboard/offers/${offer.id}`)}
        illustration={<MedalIllustration />}
        title="Félicitation"
        text="Votre tâche est publiée. Pensez à publier l'offre si ce n'est pas encore fait, puis ajoutez d'autres tâches si besoin."
      >
        {/* Nouvelle tâche : ?n=… change la clé de la page, l'assistant repart à neuf. */}
        <Button fullWidth onClick={() => router.push(`/delegate/${offer.id}?n=${Date.now()}`)}>
          Ajouter une tâche
        </Button>
        <Button fullWidth variant="secondary" onClick={() => router.push(`/dashboard/offers/${offer.id}`)}>
          Voir l&apos;offre
        </Button>
        <Button fullWidth variant="outline" onClick={() => router.push("/delegate")}>
          Ajouter une offre
        </Button>
      </InfoModal>
    </div>
  );
}
