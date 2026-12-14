"use client";
// ============================================================
// MyTests.tsx : "Mes tests" du collaborateur (GET /me/quiz-attempts) :
// faits, à passer, expirés — du plus récent au plus ancien.
//
// Limite du contrat : pour démarrer un test "à passer"
// (POST /quiz-attempts), il faut l'application_id, que
// QuizAttemptSummary ne fournit pas. Le bouton n'est donc pas proposé.
// ============================================================

import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { QuizAttemptSummary } from "@/lib/types";
import { useApi } from "@/lib/useApi";
import styles from "./dashboard.module.css";

const STATUS: Record<QuizAttemptSummary["status"], { text: string; className: string }> = {
  to_take: { text: "À passer", className: styles.badgeOpen },
  completed: { text: "Fait", className: styles.badgeDone },
  expired: { text: "Expiré", className: styles.badgeRejected },
};

const load = () => api.listMyQuizAttempts();

export function MyTests() {
  const { data, error } = useApi(load);

  return (
    <div className={`container ${styles.page}`}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Mes tests</h1>
          <p className={styles.lead}>Les tests passés lors de vos candidatures.</p>
        </div>
      </header>

      {error && <p className={`${styles.message} ${styles.error}`}>{error}</p>}
      {!error && !data && <p className={styles.message}>Chargement…</p>}
      {data?.length === 0 && <p className={styles.message}>Aucun test pour le moment.</p>}

      <ul className={styles.list}>
        {data?.map((test) => (
          <li key={test.id} className={styles.card}>
            <div className={styles.cardHead}>
              <div>
                <h2 className={styles.cardTitle}>{test.task_name}</h2>
                <p className={styles.meta}>
                  <span>Offre : {test.offer_name}</span>
                  <span>{formatDate(test.date)}</span>
                  {test.score !== null && <span>Score : {test.score} %</span>}
                </p>
              </div>
              <span className={`${styles.badge} ${STATUS[test.status].className}`}>{STATUS[test.status].text}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
