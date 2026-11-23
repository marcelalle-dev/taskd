"use client";
// ============================================================
// ApplicantsList.tsx : "Trouver un postulant".
// Une grille de cartes, filtrable par nom, métier ou compétence.
// Un clic sur une carte ouvre le profil complet.
// ============================================================

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { SearchIcon, StarIcon } from "@/components/Icons";
import { api } from "@/lib/api";
import type { Applicant, Decision } from "@/lib/types";
import { useApi } from "@/lib/useApi";
import styles from "./dashboard.module.css";

// Charge en une fois les postulants ET les décisions déjà prises.
// Promise.all lance les deux demandes en même temps et attend les deux.
async function loadAll(): Promise<{ applicants: Applicant[]; decisions: Record<string, Decision> }> {
  const [applicants, decisions] = await Promise.all([api.listApplicants(), api.listDecisions()]);
  return { applicants, decisions };
}

// Met en minuscules et retire les accents : "Cybersécurité" -> "cybersecurite".
// Ainsi, chercher "securite" trouve aussi "sécurité".
const normalize = (text: string) => text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export function ApplicantsList() {
  // loadAll est définie hors du composant : elle ne change jamais, pas besoin de useCallback.
  const { data, error } = useApi(loadAll);
  const [query, setQuery] = useState("");

  const q = normalize(query.trim());
  const applicants = (data?.applicants ?? []).filter((a) =>
    normalize([a.firstName, a.lastName, a.headline, ...a.skills].join(" ")).includes(q),
  );

  return (
    <div className={`container ${styles.page}`}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Trouver un postulant</h1>
          <p className={styles.lead}>Consultez les profils, leurs avis et leur score au quiz avant de choisir.</p>
        </div>
        <div className={styles.search}>
          <SearchIcon size={18} />
          <label htmlFor="applicant-search" className="sr-only">
            Rechercher un postulant
          </label>
          <input
            id="applicant-search"
            type="search"
            placeholder="Nom, métier, compétence…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </header>

      {error && <p className={`${styles.message} ${styles.error}`}>{error}</p>}
      {!error && !data && <p className={styles.message}>Chargement…</p>}
      {data && applicants.length === 0 && <p className={styles.message}>Aucun postulant ne correspond à « {query} ».</p>}

      <ul className={styles.grid}>
        {applicants.map((applicant) => {
          const decision = data?.decisions[applicant.id];
          return (
            <li key={applicant.id}>
              <Link href={`/dashboard/applicants/${applicant.id}`} className={styles.applicant}>
                <div className={styles.applicantHead}>
                  <Image src={applicant.avatar} alt="" width={56} height={56} className={styles.avatar} />
                  <div>
                    <p className={styles.applicantName}>
                      {applicant.lastName} {applicant.firstName}
                    </p>
                    <p className={styles.applicantHeadline}>{applicant.headline}</p>
                  </div>
                </div>
                <div className={styles.applicantStats}>
                  <span className={styles.rating}>
                    <StarIcon size={16} /> {applicant.rating.toFixed(1)}
                  </span>
                  <span>Quiz {applicant.quizScore}%</span>
                  <span>{applicant.tasksDone} tâches</span>
                  {decision === "accepted" && <span className={`${styles.badge} ${styles.badgeDone}`}>Accepté</span>}
                  {decision === "rejected" && <span className={`${styles.badge} ${styles.badgeRejected}`}>Refusé</span>}
                </div>
                <ul className={styles.tags}>
                  {applicant.skills.map((skill) => (
                    <li key={skill} className={styles.tag}>
                      {skill}
                    </li>
                  ))}
                </ul>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
