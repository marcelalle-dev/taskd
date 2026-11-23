"use client";
// ============================================================
// ApplicantProfile.tsx : le profil d'un postulant vu par le client
// (maquette "profil postulant vu par le client").
//   - en haut : identité, score au quiz, boutons Accepter / Nouveau quiz / Refuser,
//     et 3 compteurs (tâches réalisées, recommandations, heures de travail)
//   - en bas à gauche : notes et avis
//   - en bas à droite : portfolio (expériences et formations)
// ============================================================

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { Button } from "@/components/Button";
import {
  ArrowLeftIcon,
  BriefcaseIcon,
  ClockIcon,
  MailIcon,
  PhoneIcon,
  StarIcon,
  TasksIcon,
  TrophyIcon,
} from "@/components/Icons";
import { InfoModal, QuizIllustration, SuccessIllustration } from "@/components/Modal";
import { api, errorMessage } from "@/lib/api";
import type { TimelineItem } from "@/lib/types";
import { useApi } from "@/lib/useApi";
import { ProgressRing } from "./ProgressRing";
import { Stars } from "./Stars";
import styles from "./ApplicantProfile.module.css";

export function ApplicantProfile({ applicantId }: { applicantId: string }) {
  const router = useRouter();
  const load = useCallback(() => api.getApplicant(applicantId), [applicantId]);
  const { data: applicant, error } = useApi(load);

  // Quelle action est en cours ? (pour désactiver les boutons pendant l'attente)
  const [pending, setPending] = useState<"accept" | "quiz" | "reject" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  // Quelle fenêtre est ouverte ?
  const [modal, setModal] = useState<"accepted" | "quiz" | null>(null);

  // Une seule fonction pour les 3 boutons : on lui passe l'action à faire.
  async function run(action: "accept" | "quiz" | "reject") {
    setPending(action);
    setActionError(null);
    try {
      if (action === "accept") {
        await api.decide(applicantId, "accepted");
        setModal("accepted");
      } else if (action === "quiz") {
        await api.requestNewQuiz(applicantId);
        setModal("quiz");
      } else {
        await api.decide(applicantId, "rejected");
        router.push("/dashboard/applicants");
      }
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setPending(null);
    }
  }

  if (error) return <p className={styles.message}>{error}</p>;
  if (applicant === undefined) return <p className={styles.message}>Chargement du profil…</p>;
  if (applicant === null) {
    return (
      <div className={styles.message}>
        <p>Ce postulant est introuvable.</p>
        <Link href="/dashboard/applicants">Retour à la liste</Link>
      </div>
    );
  }

  return (
    <div className={`container ${styles.page}`}>
      <Link href="/dashboard/applicants" className={styles.back}>
        <ArrowLeftIcon size={20} /> Retour
      </Link>

      {/* ---------- Carte d'identité ---------- */}
      <section className={styles.identity} aria-label="Identité du postulant">
        <div className={styles.identityTop}>
          <Image src={applicant.avatar} alt="" width={140} height={140} className={styles.avatar} priority />
          <div className={styles.identityText}>
            <h1 className={styles.name}>
              {applicant.lastName} <span>{applicant.firstName}</span>
            </h1>
            <ul className={styles.contact}>
              <li>
                <BriefcaseIcon size={20} /> {applicant.headline}
              </li>
              <li>
                <MailIcon size={20} /> <a href={`mailto:${applicant.email}`}>{applicant.email}</a>
              </li>
              <li>
                <PhoneIcon size={20} /> <a href={`tel:${applicant.phone.replace(/\s/g, "")}`}>{applicant.phone}</a>
              </li>
            </ul>
          </div>
          <ProgressRing value={applicant.quizScore} label="quiz" />
        </div>

        <div className={styles.actions}>
          <Button onClick={() => run("accept")} disabled={pending !== null}>
            {pending === "accept" ? "…" : "Accepter"}
          </Button>
          <Button variant="secondary" onClick={() => run("quiz")} disabled={pending !== null}>
            {pending === "quiz" ? "…" : "Nouveau quiz"}
          </Button>
          <Button variant="outline" onClick={() => run("reject")} disabled={pending !== null}>
            {pending === "reject" ? "…" : "Refuser"}
          </Button>
        </div>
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
              <strong>{applicant.tasksDone}</strong> Tâches réalisées
            </span>
          </li>
          <li className={`${styles.stat} ${styles.statYellow}`}>
            <span className={styles.statIcon}>
              <TrophyIcon />
            </span>
            <span>
              <strong>{applicant.recommendations}</strong> Recommandations
            </span>
          </li>
          <li className={`${styles.stat} ${styles.statOrange}`}>
            <span className={styles.statIcon}>
              <ClockIcon />
            </span>
            <span>
              <strong>{applicant.hoursWorked}</strong> Heures de travail
            </span>
          </li>
        </ul>
      </section>

      <div className={styles.columns}>
        {/* ---------- Notes et avis ---------- */}
        <section className={styles.panel} aria-labelledby="reviews-title">
          <div className={styles.panelHead}>
            <h2 id="reviews-title" className={styles.panelTitle}>
              Notes et avis
            </h2>
            <span className={styles.reviewCount}>({applicant.reviewCount} avis)</span>
            <span className={styles.average}>
              <StarIcon size={18} /> <span>{applicant.rating.toFixed(1)}</span>
            </span>
          </div>
          <ul className={`${styles.scroll} ${styles.reviews}`}>
            {applicant.reviews.map((review) => (
              <li key={review.id} className={styles.review}>
                <Image src={review.avatar} alt="" width={44} height={44} className={styles.reviewAvatar} />
                <div>
                  <p className={styles.reviewAuthor}>
                    <strong>{review.author}</strong>
                    <span>{review.authorRole}</span>
                  </p>
                  <div className={styles.reviewMeta}>
                    <Stars value={review.rating} />
                    <span>{review.date}</span>
                  </div>
                  <p className={styles.reviewText}>{review.comment}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* ---------- Portfolio ---------- */}
        <section className={styles.panel} aria-labelledby="portfolio-title">
          <div className={`${styles.panelHead} ${styles.portfolioHead}`}>
            <h2 id="portfolio-title" className={styles.panelTitle}>
              Portofolio
            </h2>
            {applicant.cvUrl ? (
              <a href={applicant.cvUrl} download className={styles.cvButton}>
                Télécharger CV
              </a>
            ) : (
              <span className={`${styles.cvButton} ${styles.cvDisabled}`} title="Ce postulant n'a pas encore déposé de CV">
                CV non disponible
              </span>
            )}
          </div>
          <div className={styles.scroll}>
            <Timeline title="Expériences professionnelles" items={applicant.experiences} />
            <Timeline title="Formation académique" items={applicant.education} />
          </div>
        </section>
      </div>

      <InfoModal
        open={modal === "accepted"}
        onClose={() => router.push("/dashboard/applicants")}
        illustration={<SuccessIllustration />}
        title="Félicitation"
        text="Vous venez d'ajouter un collaborateur à votre niche de travail"
      >
        <Button fullWidth onClick={() => router.push("/dashboard/applicants")}>
          Okay
        </Button>
      </InfoModal>

      <InfoModal
        open={modal === "quiz"}
        onClose={() => setModal(null)}
        illustration={<QuizIllustration />}
        title="Quiz test"
        text={`${applicant.firstName} sera soumis à un nouveau petit test pour affirmer ses compétences`}
      >
        <Button fullWidth onClick={() => setModal(null)}>
          Okay
        </Button>
      </InfoModal>
    </div>
  );
}

// Une section du portfolio : un titre bleu et une liste avec un trait vertical à gauche.
function Timeline({ title, items }: { title: string; items: TimelineItem[] }) {
  return (
    <div className={styles.timelineBlock}>
      <h3 className={styles.timelineTitle}>{title}</h3>
      <ul className={styles.timeline}>
        {items.map((item) => (
          <li key={item.id}>
            <p className={styles.timelinePlace}>{item.place}</p>
            <p className={styles.timelineRole}>{item.title}</p>
            <p className={styles.timelinePeriod}>{item.period}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
