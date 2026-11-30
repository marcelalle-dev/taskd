"use client";
// ============================================================
// ApplicantsList.tsx : les candidats d'UNE tâche
// (GET /tasks/{task_id}/applications, propriétaire seulement),
// triés par l'API selon le score au quiz puis la date.
// Les candidatures "pending_quiz" ne sont pas visibles du délégueur.
// Un clic ouvre le profil complet du candidat.
// ============================================================

import Image from "next/image";
import Link from "next/link";
import { useCallback, useState } from "react";
import { StarIcon } from "@/components/Icons";
import { api } from "@/lib/api";
import { APPLICATION_STATUS_LABELS, formatDate } from "@/lib/format";
import { useApi } from "@/lib/useApi";
import styles from "./dashboard.module.css";

export function ApplicantsList({ taskId }: { taskId: string }) {
  const [includeRejected, setIncludeRejected] = useState(false);
  const load = useCallback(
    async () => {
      const [task, applications] = await Promise.all([api.getTask(taskId), api.listTaskApplications(taskId, includeRejected)]);
      return { task, applications };
    },
    [taskId, includeRejected],
  );
  const { data, error } = useApi(load);

  return (
    <div className={`container ${styles.page}`}>
      {data && (
        <p>
          <Link href={`/dashboard/offers/${data.task.offer_id}`}>← Retour à l&apos;offre</Link>
        </p>
      )}
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Candidats{data ? ` · ${data.task.name}` : ""}</h1>
          <p className={styles.lead}>Consultez les profils, leurs avis et leur score au quiz avant de choisir.</p>
        </div>
        <label>
          <input type="checkbox" checked={includeRejected} onChange={(e) => setIncludeRejected(e.target.checked)} /> Afficher les
          candidatures refusées
        </label>
      </header>

      {error && <p className={`${styles.message} ${styles.error}`}>{error}</p>}
      {!error && !data && <p className={styles.message}>Chargement…</p>}
      {data && data.applications.length === 0 && <p className={styles.message}>Aucune candidature pour le moment.</p>}

      <ul className={styles.grid}>
        {data?.applications.map((application) => {
          const candidate = application.candidate;
          if (!candidate) return null;
          return (
            <li key={application.id}>
              <Link href={`/dashboard/tasks/${taskId}/applicants/${candidate.user_id}`} className={styles.applicant}>
                <div className={styles.applicantHead}>
                  {candidate.avatar_url ? (
                    // Image distante : domaine inconnu, on n'utilise pas next/image.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={candidate.avatar_url} alt="" width={56} height={56} className={styles.avatar} />
                  ) : (
                    <Image src="/images/avatars/avatar-1.jpg" alt="" width={56} height={56} className={styles.avatar} />
                  )}
                  <div>
                    <p className={styles.applicantName}>{candidate.full_name}</p>
                    {candidate.title && <p className={styles.applicantHeadline}>{candidate.title}</p>}
                  </div>
                </div>
                <div className={styles.applicantStats}>
                  {candidate.average_rating != null && (
                    <span className={styles.rating}>
                      <StarIcon size={16} /> {candidate.average_rating.toFixed(1)} ({candidate.reviews_count ?? 0})
                    </span>
                  )}
                  {application.quiz_score != null && <span>Quiz {application.quiz_score}%</span>}
                  <span>Le {formatDate(application.applied_at)}</span>
                  <span className={styles.badge}>{APPLICATION_STATUS_LABELS[application.status]}</span>
                </div>
                {candidate.bio_excerpt && <p className={styles.description}>{candidate.bio_excerpt}</p>}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
