"use client";
// ============================================================
// ApplicantProfile.tsx : le profil d'un candidat vu par le délégueur
// (GET /collaborators/{user_id}/profile?task_id=…).
//   - identité, score au quiz de cette tâche, compteurs ;
//   - Accepter  : POST /applications/{id}/accept { agreed_amount } ;
//   - Nouveau quiz : POST /applications/{id}/retest (une fois par tâche) ;
//   - Refuser   : POST /applications/{id}/reject { reason? } ;
//   - avis, et CV (fonction, biographie, expériences, compétences).
// Email et téléphone ne sont renvoyés que pour un délégueur autorisé.
// ============================================================

import Image from "next/image";
import Link from "next/link";
import { useCallback, useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { ArrowLeftIcon, BriefcaseIcon, ClockIcon, MailIcon, PhoneIcon, StarIcon, TasksIcon, TrophyIcon } from "@/components/Icons";
import { InfoModal, Modal, QuizIllustration, SuccessIllustration } from "@/components/Modal";
import { TextAreaField } from "@/components/TextAreaField";
import { TextField } from "@/components/TextField";
import { api, errorMessage } from "@/lib/api";
import { APPLICATION_STATUS_LABELS, formatDate, formatMoney } from "@/lib/format";
import type { Experience } from "@/lib/types";
import { useApi } from "@/lib/useApi";
import { parseAmount } from "@/lib/validation";
import { ProgressRing } from "./ProgressRing";
import { Stars } from "./Stars";
import styles from "./ApplicantProfile.module.css";

type Props = { taskId: string; userId: string };

export function ApplicantProfile({ taskId, userId }: Props) {
  const load = useCallback(async () => {
    const [profile, task, applications] = await Promise.all([
      api.getCollaboratorProfile(userId, taskId),
      api.getTask(taskId),
      api.listTaskApplications(taskId, true),
    ]);
    const application = applications.find((a) => a.id === profile.application_id) ?? null;
    return { profile, task, application };
  }, [userId, taskId]);
  const { data, error, reload } = useApi(load);

  const [pending, setPending] = useState<"accept" | "quiz" | "reject" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [modal, setModal] = useState<"accept-form" | "reject-form" | "accepted" | "quiz" | null>(null);
  const [amount, setAmount] = useState("");
  const [amountError, setAmountError] = useState<string | undefined>();
  const [reason, setReason] = useState("");

  const backHref = `/dashboard/tasks/${taskId}/applicants`;

  async function run(action: "accept" | "quiz" | "reject", call: () => Promise<unknown>, after: typeof modal) {
    setPending(action);
    setActionError(null);
    try {
      await call();
      setModal(after);
      reload();
    } catch (err) {
      setModal(null);
      setActionError(errorMessage(err)); // ex. NO_PLACES_LEFT (409)
    } finally {
      setPending(null);
    }
  }

  if (error) return <p className={styles.message}>{error}</p>;
  if (!data) return <p className={styles.message}>Chargement du profil…</p>;

  const { profile, task, application } = data;
  const applicationId = profile.application_id ?? application?.id ?? null;
  const canDecide = applicationId !== null && application?.status === "submitted";

  function submitAccept(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = parseAmount(amount);
    if (Number.isNaN(value) || value < 1) return setAmountError("Indiquez un montant entier en XOF.");
    if (!applicationId) return;
    void run("accept", () => api.acceptApplication(applicationId, value), "accepted");
  }

  function submitReject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!applicationId) return;
    void run("reject", () => api.rejectApplication(applicationId, reason.trim() || undefined), null);
  }

  return (
    <div className={`container ${styles.page}`}>
      <Link href={backHref} className={styles.back}>
        <ArrowLeftIcon size={20} /> Retour aux candidats
      </Link>

      <section className={styles.identity} aria-label="Identité du candidat">
        <div className={styles.identityTop}>
          {profile.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.avatar_url} alt="" width={140} height={140} className={styles.avatar} />
          ) : (
            <Image src="/images/avatars/avatar-1.jpg" alt="" width={140} height={140} className={styles.avatar} />
          )}
          <div className={styles.identityText}>
            <h1 className={styles.name}>{profile.full_name}</h1>
            <ul className={styles.contact}>
              {profile.title && (
                <li>
                  <BriefcaseIcon size={20} /> {profile.title}
                </li>
              )}
              {profile.email && (
                <li>
                  <MailIcon size={20} /> <a href={`mailto:${profile.email}`}>{profile.email}</a>
                </li>
              )}
              {profile.phone_number && (
                <li>
                  <PhoneIcon size={20} /> <a href={`tel:${profile.phone_number}`}>{profile.phone_number}</a>
                </li>
              )}
              <li>
                Tâche : {task.name}
                {application && ` · candidature ${APPLICATION_STATUS_LABELS[application.status].toLowerCase()}`}
              </li>
            </ul>
          </div>
          {profile.last_quiz_score != null && <ProgressRing value={profile.last_quiz_score} label="quiz" />}
        </div>

        {canDecide && (
          <div className={styles.actions}>
            <Button
              onClick={() => {
                setAmount(String(task.budget?.min ?? ""));
                setAmountError(undefined);
                setModal("accept-form");
              }}
              disabled={pending !== null}
            >
              Accepter
            </Button>
            {task.has_quiz && (
              <Button
                variant="secondary"
                onClick={() => applicationId && run("quiz", () => api.retestApplication(applicationId), "quiz")}
                disabled={pending !== null}
              >
                {pending === "quiz" ? "…" : "Nouveau quiz"}
              </Button>
            )}
            <Button variant="outline" onClick={() => setModal("reject-form")} disabled={pending !== null}>
              Refuser
            </Button>
          </div>
        )}
        {application?.agreed_amount != null && <p>Montant convenu : {formatMoney({ currency: "XOF", min: application.agreed_amount, max: application.agreed_amount })}</p>}
        {application?.respond_before && <p>Réponse attendue avant le {formatDate(application.respond_before)}</p>}
        {actionError && (
          <p role="alert" className={styles.actionError}>
            {actionError}
          </p>
        )}

        <ul className={styles.stats}>
          <li className={`${styles.stat} ${styles.statGreen}`}>
            <span className={styles.statIcon}>
              <TasksIcon />
            </span>
            <span>
              <strong>{profile.completed_tasks_count}</strong> Tâches réalisées
            </span>
          </li>
          <li className={`${styles.stat} ${styles.statYellow}`}>
            <span className={styles.statIcon}>
              <TrophyIcon />
            </span>
            <span>
              <strong>{profile.recommendations_count}</strong> Recommandations
            </span>
          </li>
          <li className={`${styles.stat} ${styles.statOrange}`}>
            <span className={styles.statIcon}>
              <ClockIcon />
            </span>
            <span>
              <strong>{profile.hours_worked}</strong> Heures de travail
            </span>
          </li>
        </ul>
      </section>

      <div className={styles.columns}>
        <section className={styles.panel} aria-labelledby="reviews-title">
          <div className={styles.panelHead}>
            <h2 id="reviews-title" className={styles.panelTitle}>
              Notes et avis
            </h2>
            <span className={styles.reviewCount}>({profile.reviews_count} avis)</span>
            {profile.average_rating != null && (
              <span className={styles.average}>
                <StarIcon size={18} /> <span>{profile.average_rating.toFixed(1)}</span>
              </span>
            )}
          </div>
          <ul className={`${styles.scroll} ${styles.reviews}`}>
            {(profile.reviews ?? []).map((review, index) => (
              <li key={`${review.author_name}-${index}`} className={styles.review}>
                <div>
                  <p className={styles.reviewAuthor}>
                    <strong>{review.author_name}</strong>
                    {review.author_function && <span>{review.author_function}</span>}
                  </p>
                  <div className={styles.reviewMeta}>
                    <Stars value={review.rating} />
                    <span>{formatDate(review.created_at)}</span>
                  </div>
                  {review.comment && <p className={styles.reviewText}>{review.comment}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.panel} aria-labelledby="cv-title">
          <div className={`${styles.panelHead} ${styles.portfolioHead}`}>
            <h2 id="cv-title" className={styles.panelTitle}>
              CV
            </h2>
          </div>
          <div className={styles.scroll}>
            {profile.cv?.function && <p className={styles.timelineRole}>{profile.cv.function}</p>}
            {profile.cv?.biography && <p>{profile.cv.biography}</p>}
            <Timeline title="Expériences professionnelles" items={profile.cv?.experiences ?? []} />
            {(profile.cv?.skills?.length ?? 0) > 0 && (
              <div className={styles.timelineBlock}>
                <h3 className={styles.timelineTitle}>Compétences</h3>
                <ul>
                  {profile.cv?.skills?.map((skill) => (
                    <li key={skill.skill_id}>
                      {skill.name ?? skill.skill_id}
                      {skill.function && ` — ${skill.function}`}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Saisie du montant convenu (obligatoire pour accepter) */}
      <Modal open={modal === "accept-form"} onClose={() => setModal(null)}>
        <form onSubmit={submitAccept} noValidate>
          <TextField
            label={`Montant convenu (XOF) · budget de la tâche : ${formatMoney(task.budget)}`}
            name="agreed_amount"
            inputMode="numeric"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setAmountError(undefined);
            }}
            error={amountError}
          />
          <Button type="submit" fullWidth disabled={pending !== null} style={{ marginTop: "1rem" }}>
            {pending === "accept" ? "…" : "Retenir ce candidat"}
          </Button>
          <Button type="button" variant="outline" fullWidth onClick={() => setModal(null)} style={{ marginTop: "0.5rem" }}>
            Annuler
          </Button>
        </form>
      </Modal>

      <Modal open={modal === "reject-form"} onClose={() => setModal(null)}>
        <form onSubmit={submitReject} noValidate>
          <TextAreaField
            label="Motif (facultatif, 500 caractères max.)"
            name="reason"
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <Button type="submit" fullWidth disabled={pending !== null} style={{ marginTop: "1rem" }}>
            {pending === "reject" ? "…" : "Refuser la candidature"}
          </Button>
          <Button type="button" variant="outline" fullWidth onClick={() => setModal(null)} style={{ marginTop: "0.5rem" }}>
            Annuler
          </Button>
        </form>
      </Modal>

      <InfoModal
        open={modal === "accepted"}
        onClose={() => setModal(null)}
        illustration={<SuccessIllustration />}
        title="Félicitation"
        text="Candidat retenu. Il a 48 h pour accepter ou décliner la tâche."
      >
        <Button fullWidth onClick={() => setModal(null)}>
          Okay
        </Button>
      </InfoModal>

      <InfoModal
        open={modal === "quiz"}
        onClose={() => setModal(null)}
        illustration={<QuizIllustration />}
        title="Quiz test"
        text={`${profile.full_name} est invité(e) à repasser le test de cette tâche.`}
      >
        <Button fullWidth onClick={() => setModal(null)}>
          Okay
        </Button>
      </InfoModal>
    </div>
  );
}

function Timeline({ title, items }: { title: string; items: Experience[] }) {
  if (items.length === 0) return null;
  return (
    <div className={styles.timelineBlock}>
      <h3 className={styles.timelineTitle}>{title}</h3>
      <ul className={styles.timeline}>
        {items.map((item, index) => (
          <li key={item.id ?? index}>
            <p className={styles.timelinePlace}>{item.name}</p>
            {item.activity && <p className={styles.timelineRole}>{item.activity}</p>}
            <p className={styles.timelinePeriod}>
              {item.start_date} – {item.end_date ?? "aujourd'hui"}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
