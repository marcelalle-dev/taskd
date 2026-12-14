"use client";
// ============================================================
// QuestionsStep.tsx : étape 4 "Tests" (facultative, PUT /tasks/{id}/quiz).
// Règles du contrat :
//  - 1 à 30 questions ; énoncé de 10 à 500 caractères ;
//  - 2 à 6 réponses par question, exactement une bonne ;
//  - somme des durées entre 60 et 3600 secondes.
// Un quiz devient non modifiable dès qu'un candidat l'a passé (QUIZ_LOCKED).
// ============================================================

import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { PlusIcon, TrashIcon } from "@/components/Icons";
import { TextField } from "@/components/TextField";
import type { QuizQuestionInput } from "@/lib/types";
import styles from "./wizard.module.css";

// Une question en cours de préparation (id local pour la liste React).
export type QuestionDraft = QuizQuestionInput & { localId: string };

export const MAX_QUESTIONS = 30;
const MAX_ANSWERS = 6;
const EMPTY_ANSWERS = ["", "", "", ""];

type QuestionsStepProps = {
  title: string;
  onTitleChange: (title: string) => void;
  questions: QuestionDraft[];
  onChange: (questions: QuestionDraft[]) => void;
  locked: boolean;
  nav: ReactNode;
};

export function QuestionsStep({ title, onTitleChange, questions, onChange, locked, nav }: QuestionsStepProps) {
  const [statement, setStatement] = useState("");
  const [answers, setAnswers] = useState<string[]>(EMPTY_ANSWERS);
  const [correct, setCorrect] = useState(0);
  const [duration, setDuration] = useState("60");
  const [error, setError] = useState<string | null>(null);

  const totalSeconds = questions.reduce((sum, q) => sum + (q.duration_seconds ?? 60), 0);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const filled = answers.map((text, index) => ({ text: text.trim(), index })).filter((a) => a.text !== "");
    const seconds = Number(duration);

    const text = statement.trim();
    if (text.length < 10 || text.length > 500) return setError("L'énoncé doit faire entre 10 et 500 caractères.");
    if (filled.length < 2) return setError("Proposez au moins deux réponses.");
    if (!filled.some((a) => a.index === correct)) return setError("La bonne réponse cochée est vide.");
    if (!Number.isInteger(seconds) || seconds < 1) return setError("Indiquez une durée en secondes (nombre entier).");
    if (questions.length >= MAX_QUESTIONS) return setError("30 questions maximum.");

    onChange([
      ...questions,
      {
        localId: `q-${Date.now().toString(36)}`,
        statement: text,
        duration_seconds: seconds,
        options: filled.map((a) => ({ label: a.text, is_correct: a.index === correct })),
      },
    ]);
    setStatement("");
    setAnswers(EMPTY_ANSWERS);
    setCorrect(0);
    setError(null);
  }

  if (locked) {
    return (
      <>
        <div className={`${styles.left} ${styles.leftCard}`}>
          <p className={styles.empty}>Un candidat a déjà passé ce test : il ne peut plus être modifié.</p>
        </div>
        <div className={styles.right}>{nav}</div>
      </>
    );
  }

  return (
    <>
      <div className={`${styles.left} ${styles.leftCard}`}>
        <form onSubmit={handleSubmit} className={styles.questionForm} noValidate>
          <TextField
            label="Question (10 à 500 caractères)"
            name="statement"
            placeholder="Mettez votre question"
            value={statement}
            onChange={(event) => setStatement(event.target.value)}
          />

          <fieldset className={styles.answers}>
            <legend className={styles.subheading}>Réponses (cochez la bonne)</legend>
            {answers.map((answer, index) => (
              <div key={index} className={styles.answerRow}>
                <input
                  type="radio"
                  name="correct"
                  checked={correct === index}
                  onChange={() => setCorrect(index)}
                  aria-label={`Réponse ${index + 1} est la bonne`}
                />
                <input
                  className={styles.answerInput}
                  placeholder={`Réponse ${index + 1}${index > 1 ? " (facultative)" : ""}`}
                  value={answer}
                  aria-label={`Réponse ${index + 1}`}
                  onChange={(event) => setAnswers(answers.map((a, i) => (i === index ? event.target.value : a)))}
                />
              </div>
            ))}
            {answers.length < MAX_ANSWERS && (
              <Button type="button" size="sm" variant="outline" onClick={() => setAnswers([...answers, ""])}>
                <PlusIcon size={16} /> Ajouter une réponse
              </Button>
            )}
          </fieldset>

          <TextField
            label="Durée de la question (secondes)"
            name="duration_seconds"
            type="number"
            min={1}
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
          />

          {error && (
            <p role="alert" className={styles.fieldError}>
              {error}
            </p>
          )}

          <Button type="submit" size="sm" variant="outline">
            <PlusIcon size={18} /> Ajouter la question
          </Button>
        </form>
      </div>

      <div className={styles.right}>
        <TextField
          label="Titre du test"
          name="quiz-title"
          placeholder="ex. Test de mise en page"
          value={title}
          onChange={(event) => onTitleChange(event.target.value)}
        />
        <p className={styles.subheading}>
          Questions du test ({questions.length}) · durée totale {totalSeconds} s
        </p>
        {questions.length === 0 ? (
          <p className={styles.empty}>
            Le test est facultatif. Sans question, les postulants seront évalués sur leur profil.
          </p>
        ) : (
          <ol className={styles.questionList}>
            {questions.map((question) => (
              <li key={question.localId}>
                <div>
                  <p className={styles.questionPrompt}>{question.statement}</p>
                  <p className={styles.questionAnswer}>
                    Bonne réponse : {question.options.find((o) => o.is_correct)?.label} · {question.duration_seconds ?? 60} s
                  </p>
                </div>
                <button
                  type="button"
                  className={styles.iconDanger}
                  onClick={() => onChange(questions.filter((q) => q.localId !== question.localId))}
                  aria-label={`Supprimer la question « ${question.statement} »`}
                >
                  <TrashIcon size={20} />
                </button>
              </li>
            ))}
          </ol>
        )}
        {nav}
      </div>
    </>
  );
}
