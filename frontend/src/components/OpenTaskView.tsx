"use client";
// ============================================================
// OpenTaskView.tsx : le détail d'une tâche ouverte (GET /open-tasks/{id})
// et le formulaire de candidature (POST /tasks/{task_id}/applications).
//
// Sans quiz : la candidature est "submitted" tout de suite.
// Avec quiz : elle est "pending_quiz" et le chronomètre du quiz démarre
// immédiatement côté serveur -> on ouvre aussitôt la page du quiz.
// ============================================================

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/Button";
import { TextAreaField } from "@/components/TextAreaField";
import { api, errorMessage, isApiError } from "@/lib/api";
import { formatDate, formatFileSize, formatMoney, LEVEL_LABELS } from "@/lib/format";
import { useApi } from "@/lib/useApi";
import { useSession } from "@/lib/useSession";
import styles from "@/components/dashboard/dashboard.module.css";

export function OpenTaskView({ taskId }: { taskId: string }) {
  const router = useRouter();
  const { role } = useSession();
  const load = useCallback(() => api.getOpenTask(taskId), [taskId]);
  const { data: task, error } = useApi(load);
  const [motivation, setMotivation] = useState("");
  const [sending, setSending] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [profileIncomplete, setProfileIncomplete] = useState(false);
  const [applied, setApplied] = useState(false);

  async function handleApply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!task) return;
    if (task.has_quiz) {
      const ok = window.confirm(
        `Cette tâche comporte un test de ${task.quiz_questions_count ?? "?"} question(s). Le chronomètre démarre dès l'envoi de la candidature et vous ne pourrez pas revenir en arrière. Continuer ?`,
      );
      if (!ok) return;
    }
    setSending(true);
    setApplyError(null);
    try {
      const { quiz_attempt } = await api.apply(task.id, motivation.trim() || undefined);
      if (quiz_attempt) {
        router.push(`/quiz/${quiz_attempt.id}`);
        return;
      }
      setApplied(true);
    } catch (err) {
      setProfileIncomplete(isApiError(err, "PROFILE_INCOMPLETE"));
      setApplyError(errorMessage(err));
    } finally {
      setSending(false);
    }
  }

  async function download(attachmentId: string) {
    try {
      const { url } = await api.getAttachmentUrl(attachmentId); // lien signé valable 15 min
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setApplyError(errorMessage(err));
    }
  }

  if (error) return <p className={`${styles.message} ${styles.error}`}>{error}</p>;
  if (!task) return <p className={styles.message}>Chargement de la tâche…</p>;

  return (
    <div className={`container ${styles.page}`}>
      <p>
        <Link href="/tasks">← Toutes les tâches</Link>
      </p>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>{task.name}</h1>
          <p className={styles.meta}>
            <span>Par {task.delegator_name}</span>
            {task.delegator_average_rating != null && (
              <span>
                ★ {task.delegator_average_rating.toFixed(1)} ({task.delegator_reviews_count ?? 0} avis)
              </span>
            )}
            <span>Budget : {formatMoney(task.budget)}</span>
            <span>À rendre le {formatDate(task.deadline)}</span>
            {task.required_level && <span>Niveau : {LEVEL_LABELS[task.required_level]}</span>}
            {task.places_left !== undefined && <span>Places restantes : {task.places_left}</span>}
            {task.has_quiz && <span>Test : {task.quiz_questions_count} question(s)</span>}
          </p>
        </div>
      </header>

      <p className={styles.description} style={{ whiteSpace: "pre-line" }}>
        {task.description}
      </p>
      <ul className={styles.tags}>
        {task.skills.map((skill) => (
          <li key={skill.id} className={styles.tag}>
            {skill.name}
          </li>
        ))}
      </ul>

      {task.attachments && task.attachments.length > 0 && (
        <section style={{ marginTop: "1.5rem" }}>
          <h2 className={styles.cardTitle}>Pièces jointes</h2>
          <ul className={styles.taskList}>
            {task.attachments.map((file) => (
              <li key={file.id} className={styles.taskRow}>
                <span>{file.name}</span>
                <span>{formatFileSize(file.size)}</span>
                <Button size="sm" variant="outline" onClick={() => download(file.id)}>
                  Télécharger
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section style={{ marginTop: "2rem", maxWidth: "40rem" }}>
        {task.already_applied || applied ? (
          <p className={`${styles.badge} ${styles.badgeDone}`}>Candidature envoyée</p>
        ) : role === "collaborator" ? (
          <form onSubmit={handleApply} noValidate>
            <TextAreaField
              label="Message de motivation (facultatif, 1000 caractères max.)"
              name="motivation_message"
              maxLength={1000}
              value={motivation}
              onChange={(event) => setMotivation(event.target.value)}
            />
            <Button type="submit" disabled={sending} style={{ marginTop: "1rem" }}>
              {sending ? "Envoi…" : task.has_quiz ? "Postuler et passer le test" : "Postuler"}
            </Button>
          </form>
        ) : (
          <p className={styles.message}>Passez en collaborateur (menu du compte) pour postuler.</p>
        )}
        {applyError && (
          <p role="alert" className={`${styles.message} ${styles.error}`}>
            {applyError}
          </p>
        )}
        {profileIncomplete && <ButtonLink href="/profile">Compléter mon profil</ButtonLink>}
      </section>

      {task.delegator_reviews && task.delegator_reviews.length > 0 && (
        <section style={{ marginTop: "2rem" }}>
          <h2 className={styles.cardTitle}>Avis sur le délégueur</h2>
          <ul className={styles.list}>
            {task.delegator_reviews.map((review, index) => (
              <li key={`${review.author_name}-${index}`} className={styles.card}>
                <p className={styles.meta}>
                  <strong>{review.author_name}</strong>
                  {review.author_function && <span>{review.author_function}</span>}
                  <span>★ {review.rating}/5</span>
                  <span>{formatDate(review.created_at)}</span>
                </p>
                {review.comment && <p>{review.comment}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
