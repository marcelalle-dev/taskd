"use client";
// ============================================================
// QuizRunner.tsx : passage d'un quiz par le candidat.
//  - GET  /quiz-attempts/{id}/current-question : question en cours
//    (reprend après un rechargement de page) ;
//  - POST /quiz-attempts/{id}/answers : répond, sans retour possible.
// Le chronomètre est celui du SERVEUR (expires_at) : on ne fait
// qu'afficher le compte à rebours. Temps écoulé -> le serveur soumet
// et renvoie completed: true avec le résultat.
// Les options ne contiennent jamais la bonne réponse.
// ============================================================

import { useEffect, useState } from "react";
import { Button, ButtonLink } from "@/components/Button";
import { api, errorMessage } from "@/lib/api";
import type { AttemptState } from "@/lib/types";
import styles from "@/components/dashboard/dashboard.module.css";

function secondsLeft(expiresAt: string, now: number): number {
  return Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 1000));
}

export function QuizRunner({ attemptId }: { attemptId: string }) {
  const [state, setState] = useState<AttemptState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [choice, setChoice] = useState<string>("");
  const [sending, setSending] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [reloadKey, setReloadKey] = useState(0); // +1 = redemander l'état au serveur

  // Lecture de l'état (au chargement, puis quand le temps est écoulé).
  useEffect(() => {
    let cancelled = false;
    api
      .getCurrentQuestion(attemptId)
      .then((next) => {
        if (cancelled) return;
        setState(next);
        setError(null);
      })
      .catch((err) => !cancelled && setError(errorMessage(err)));
    return () => {
      cancelled = true;
    };
  }, [attemptId, reloadKey]);

  // Compte à rebours affiché ; à zéro, le serveur soumet : on relit l'état.
  useEffect(() => {
    if (!state || state.completed) return;
    const timer = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (secondsLeft(state.expires_at, current) === 0) setReloadKey((k) => k + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [state]);

  const remaining = state ? secondsLeft(state.expires_at, now) : 0;

  async function answer() {
    if (!state?.question || !choice) return;
    setSending(true);
    try {
      setState(await api.answerQuestion(attemptId, state.question.id, choice));
      setChoice("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  }

  if (error && !state) return <p className={`${styles.message} ${styles.error}`}>{error}</p>;
  if (!state) return <p className={styles.message}>Chargement du test…</p>;

  if (state.completed) {
    return (
      <div className={`container ${styles.page}`}>
        <h1 className={styles.title}>Test terminé</h1>
        {state.result ? (
          <p className={styles.lead}>
            Votre score : <strong>{state.result.score} %</strong>
            {state.result.threshold !== undefined && ` (seuil indicatif : ${state.result.threshold} %)`}
          </p>
        ) : (
          <p className={styles.lead}>Vos réponses ont été enregistrées.</p>
        )}
        <p>Votre candidature est transmise au délégueur.</p>
        <ButtonLink href="/dashboard/tests">Voir mes tests</ButtonLink>
      </div>
    );
  }

  const minutes = Math.floor(remaining / 60);
  const seconds = String(remaining % 60).padStart(2, "0");

  return (
    <div className={`container ${styles.page}`}>
      <header className={styles.header}>
        <h1 className={styles.title}>
          Quiz {state.current_index}/{state.questions_count}
        </h1>
        <p className={styles.lead} aria-live="polite">
          Temps restant : {minutes}:{seconds}
        </p>
      </header>

      {state.question && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void answer();
          }}
        >
          <fieldset style={{ border: 0, padding: 0 }}>
            <legend className={styles.cardTitle}>{state.question.statement}</legend>
            {state.question.options.map((option) => (
              <label key={option.id} style={{ display: "flex", gap: "0.5rem", margin: "0.75rem 0" }}>
                <input
                  type="radio"
                  name="option"
                  value={option.id}
                  checked={choice === option.id}
                  onChange={() => setChoice(option.id)}
                />
                {option.label}
              </label>
            ))}
          </fieldset>
          {error && (
            <p role="alert" className={`${styles.message} ${styles.error}`}>
              {error}
            </p>
          )}
          <Button type="submit" disabled={!choice || sending}>
            {sending ? "Envoi…" : state.current_index === state.questions_count ? "Terminer" : "Question suivante"}
          </Button>
          <p className={styles.lead}>Attention : une réponse validée ne peut plus être modifiée.</p>
        </form>
      )}
    </div>
  );
}
