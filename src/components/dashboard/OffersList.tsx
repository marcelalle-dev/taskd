"use client";
// ============================================================
// OffersList.tsx : "Mes offres" — les offres du client et leurs tâches.
// ============================================================

import Link from "next/link";
import { useCallback } from "react";
import { ButtonLink } from "@/components/Button";
import { PlusIcon } from "@/components/Icons";
import { api } from "@/lib/api";
import { formatBudget, formatDate } from "@/lib/format";
import { useApi } from "@/lib/useApi";
import { StatusBadge } from "./StatusBadge";
import styles from "./dashboard.module.css";

export function OffersList() {
  const load = useCallback(() => api.listOffers(), []);
  const { data: offers, error } = useApi(load);

  return (
    <div className={`container ${styles.page}`}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Mes offres</h1>
          <p className={styles.lead}>Retrouvez vos offres et les tâches que vous avez déléguées.</p>
        </div>
        <ButtonLink href="/delegate" size="sm">
          <PlusIcon size={18} /> Nouvelle offre
        </ButtonLink>
      </header>

      {error && <p className={`${styles.message} ${styles.error}`}>{error}</p>}
      {!error && offers === undefined && <p className={styles.message}>Chargement…</p>}

      {offers?.length === 0 && (
        <div className={styles.empty}>
          <p>Vous n&apos;avez encore créé aucune offre. Commencez par en créer une, puis associez-y vos tâches.</p>
          <ButtonLink href="/delegate">Déléguer une tâche</ButtonLink>
        </div>
      )}

      {offers && offers.length > 0 && (
        <ul className={styles.list}>
          {offers.map((offer) => (
            <li key={offer.id} className={styles.card}>
              <div className={styles.cardHead}>
                <div>
                  <h2 className={styles.cardTitle}>{offer.name}</h2>
                  <p className={styles.meta}>
                    <span>Budget : {formatBudget(offer.budgetMin, offer.budgetMax, offer.currency)}</span>
                    <span>Créée le {formatDate(offer.createdAt)}</span>
                    <span>
                      {offer.tasks.length} tâche{offer.tasks.length > 1 ? "s" : ""}
                    </span>
                  </p>
                </div>
                <ButtonLink href={`/delegate/${offer.id}`} size="sm" variant="outline">
                  <PlusIcon size={18} /> Ajouter une tâche
                </ButtonLink>
              </div>

              {offer.tasks.length > 0 && (
                <ul className={styles.taskList}>
                  {offer.tasks.map((task) => (
                    <li key={task.id} className={styles.taskRow}>
                      <strong>{task.title}</strong>
                      <span>À rendre le {formatDate(task.deadline)}</span>
                      <StatusBadge status={task.status} />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}

      {offers && offers.length > 0 && (
        <p className={styles.lead} style={{ marginTop: "2rem" }}>
          Besoin d&apos;un collaborateur ? <Link href="/dashboard/applicants">Parcourez les postulants</Link>.
        </p>
      )}
    </div>
  );
}
