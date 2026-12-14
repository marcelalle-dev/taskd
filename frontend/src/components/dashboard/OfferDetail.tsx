"use client";
// ============================================================
// OfferDetail.tsx : le détail d'une offre et de ses tâches
// (GET /offers/{offer_id}, propriétaire seulement).
//  - "Publier l'offre" (POST /offers/{id}/publish) si elle est en brouillon
//  - par tâche : compléter le brouillon, voir les candidats, clôturer
// ============================================================

import Link from "next/link";
import { useCallback, useState } from "react";
import { Button, ButtonLink } from "@/components/Button";
import { PlusIcon } from "@/components/Icons";
import { api, errorMessage } from "@/lib/api";
import { formatDate, formatMoney, LEVEL_LABELS } from "@/lib/format";
import type { Task } from "@/lib/types";
import { useApi } from "@/lib/useApi";
import { OfferStatusBadge, StatusBadge } from "./StatusBadge";
import styles from "./dashboard.module.css";

// Une tâche attribuée, en cours ou livrée peut être clôturée (PATCH status: completed).
const CLOSABLE: Task["status"][] = ["assigned", "in_progress", "delivered"];

export function OfferDetail({ offerId }: { offerId: string }) {
  const load = useCallback(() => api.getOffer(offerId), [offerId]);
  const { data: offer, error, reload } = useApi(load);
  const [pending, setPending] = useState<string | null>(null); // id de l'action en cours
  const [actionError, setActionError] = useState<string | null>(null);

  async function run(key: string, action: () => Promise<unknown>) {
    setPending(key);
    setActionError(null);
    try {
      await action();
      reload();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setPending(null);
    }
  }

  if (error) return <p className={`${styles.message} ${styles.error}`}>{error}</p>;
  if (!offer) return <p className={styles.message}>Chargement de l&apos;offre…</p>;

  return (
    <div className={`container ${styles.page}`}>
      <p>
        <Link href="/dashboard/offers">← Mes offres</Link>
      </p>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>{offer.name}</h1>
          <p className={styles.meta}>
            <span>Budget : {formatMoney(offer.budget)}</span>
            <span>Créée le {formatDate(offer.created_at)}</span>
            <OfferStatusBadge status={offer.status} />
          </p>
          {offer.description && <p className={styles.lead}>{offer.description}</p>}
        </div>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <ButtonLink href={`/delegate/${offer.id}`} size="sm" variant="outline">
            <PlusIcon size={18} /> Ajouter une tâche
          </ButtonLink>
          {offer.status === "draft" && (
            <Button size="sm" disabled={pending !== null} onClick={() => run("publish", () => api.publishOffer(offer.id))}>
              {pending === "publish" ? "Publication…" : "Publier l'offre"}
            </Button>
          )}
        </div>
      </header>

      {offer.budget_warning && (
        <p className={styles.message} role="note">
          Attention : la somme des budgets maximum des tâches dépasse le budget maximum de l&apos;offre.
        </p>
      )}
      {actionError && (
        <p role="alert" className={`${styles.message} ${styles.error}`}>
          {actionError}
        </p>
      )}

      {offer.tasks.length === 0 ? (
        <div className={styles.empty}>
          <p>Aucune tâche dans cette offre. Une offre doit contenir au moins une tâche complète pour être publiée.</p>
          <ButtonLink href={`/delegate/${offer.id}`}>Ajouter une tâche</ButtonLink>
        </div>
      ) : (
        <ul className={styles.list}>
          {offer.tasks.map((task) => (
            <li key={task.id} className={styles.card}>
              <div className={styles.cardHead}>
                <div>
                  <h2 className={styles.cardTitle}>{task.name}</h2>
                  <p className={styles.meta}>
                    <span>À rendre le {formatDate(task.deadline)}</span>
                    {task.budget && <span>Budget : {formatMoney(task.budget)}</span>}
                    {task.required_level && <span>Niveau : {LEVEL_LABELS[task.required_level]}</span>}
                    {task.places_count !== undefined && (
                      <span>
                        Places : {task.places_left ?? "?"} / {task.places_count}
                      </span>
                    )}
                    {task.has_quiz && <span>Avec test</span>}
                    <span>
                      {task.applications_count ?? 0} candidature{(task.applications_count ?? 0) > 1 ? "s" : ""}
                    </span>
                  </p>
                </div>
                <StatusBadge status={task.status} />
              </div>

              {task.skills && task.skills.length > 0 && (
                <ul className={styles.tags}>
                  {task.skills.map((skill) => (
                    <li key={skill.id} className={styles.tag}>
                      {skill.name}
                    </li>
                  ))}
                </ul>
              )}

              <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "1rem" }}>
                {task.status === "draft" && (
                  <ButtonLink href={`/delegate/${offer.id}?task=${task.id}`} size="sm" variant="outline">
                    Compléter et publier
                  </ButtonLink>
                )}
                {task.status !== "draft" && (
                  <ButtonLink href={`/dashboard/tasks/${task.id}/applicants`} size="sm" variant="outline">
                    Voir les candidats
                  </ButtonLink>
                )}
                {CLOSABLE.includes(task.status) && (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={pending !== null}
                    onClick={() => run(`close-${task.id}`, () => api.updateTask(task.id, { status: "completed" }))}
                  >
                    {pending === `close-${task.id}` ? "…" : "Marquer terminée"}
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
