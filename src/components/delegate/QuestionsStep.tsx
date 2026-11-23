"use client";
// ============================================================
// QuestionsStep.tsx : étape "Tests" (facultative).
// Le client prépare des questions à choix multiples ; les postulants
// y répondront pour prouver leurs compétences.
// Chaque question : un énoncé, 2 à 4 réponses, une seule bonne réponse.
// ============================================================

import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { PlusIcon, TrashIcon } from "@/components/Icons";
import { TextField } from "@/components/TextField";
import { newId } from "@/lib/api";
import type { Question } from "@/lib/types";
import styles from "./wizard.module.css";

type QuestionsStepProps = {
  questions: Question[];
  onChange: (questions: Question[]) => void;
  nav: ReactNode;
};

const EMPTY_ANSWERS = ["", "", "", ""];

export function QuestionsStep({ questions, onChange, nav }: QuestionsStepProps) {
  const [prompt, setPrompt] = useState("");
  const [answers, setAnswers] = useState<string[]>(EMPTY_ANSWERS);
  const [correct, setCorrect] = useState(0);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // On garde les réponses remplies, en retenant leur position d'origine
    // pour savoir laquelle était cochée comme bonne réponse.
    const filled = answers.map((text, index) => ({ text: text.trim(), index })).filter((a) => a.text !== "");

    if (prompt.trim() === "") return setError("Écrivez l'énoncé de la question.");
    if (filled.length < 2) return setError("Proposez au moins deux réponses.");
    const correctPosition = filled.findIndex((a) => a.index === correct);
    if (correctPosition === -1) return setError("La bonne réponse cochée est vide.");

    onChange([
      ...questions,
      { id: newId(), prompt: prompt.trim(), answers: filled.map((a) => a.text), correctAnswer: correctPosition },
    ]);
    // On vide le formulaire pour la question suivante.
    setPrompt("");
    setAnswers(EMPTY_ANSWERS);
    setCorrect(0);
    setError(null);
  }

  return (
    <>
      <div className={`${styles.left} ${styles.leftCard}`}>
        <form onSubmit={handleSubmit} className={styles.questionForm} noValidate>
          <TextField
            label="Question"
            name="prompt"
            placeholder="Mettez votre question"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
          />

          {/* fieldset : les 4 réponses + le choix de la bonne forment un groupe */}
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
          </fieldset>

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
        <p className={styles.subheading}>Questions du test ({questions.length})</p>
        {questions.length === 0 ? (
          <p className={styles.empty}>
            Le test est facultatif. Sans question, les postulants seront évalués sur leur profil.
          </p>
        ) : (
          <ol className={styles.questionList}>
            {questions.map((question) => (
              <li key={question.id}>
                <div>
                  <p className={styles.questionPrompt}>{question.prompt}</p>
                  <p className={styles.questionAnswer}>Bonne réponse : {question.answers[question.correctAnswer]}</p>
                </div>
                <button
                  type="button"
                  className={styles.iconDanger}
                  onClick={() => onChange(questions.filter((q) => q.id !== question.id))}
                  aria-label={`Supprimer la question « ${question.prompt} »`}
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
