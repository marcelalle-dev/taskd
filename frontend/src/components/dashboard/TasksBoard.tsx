"use client";
// ============================================================
// TasksBoard.tsx : "Suivi de tâches" et "Historiques" du délégueur.
// Même composant pour les deux pages, avec un `mode` :
//  - tracking : les tâches pas encore terminées
//  - history  : les tâches terminées ou annulées
//
// Le contrat n'a pas de route "toutes mes tâches" : on lit les offres
// (GET /me/offers, 50 max) puis le détail de chacune (GET /offers/{id}).
// ============================================================

import Link from "next/link";
import { useCallback } from "react";
import { ButtonLink } from "@/components/Button";
import { api } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import type { Offer, Task } from "@/lib/types";
import { useApi } from "@/lib/useApi";
import { StatusBadge } from "./StatusBadge";
import styles from "./dashboard.module.css";

type Row = { task: Task; offer: Offer };

const FINISHED: Task["status"][] = ["completed", "cancelled"];

async function loadRows(): Promise<Row[]> {
  const page = await api.listMyOffers({ page: 1, page_size: 50 });
  const offers = await Promise.all(page.items.map((summary) => api.getOffer(summary.id)));
  return offers.flatMap((offer) => offer.tasks.map((task) => ({ task, offer })));
}

const TEXTS = {
  tracking: {
    title: "Suivi de tâches",
    lead: "Les tâches en cours et celles qui attendent encore un collaborateur.",
    empty: "Aucune tâche en cours. Déléguez votre première tâche pour la suivre ici.",
  },
  history: {
    title: "Historiques",
    lead: "Les tâches terminées ou annulées.",
    empty: "Aucune tâche terminée pour l'instant.",
  },
};

export function TasksBoard({ mode }: { mode: "tracking" | "history" }) {
  const load = useCallback(() => loadRows(), []);
  const { data, error } = useApi(load);

  const rows = (data ?? []).filter((row) =>
    mode === "history" ? FINISHED.includes(row.task.status) : !FINISHED.includes(row.task.status),
  );
  const text = TEXTS[mode];

  return (
    <div className={`container ${styles.page}`}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>{text.title}</h1>
          <p className={styles.lead}>{text.lead}</p>
        </div>
      </header>

      {error && <p className={`${styles.message} ${styles.error}`}>{error}</p>}
      {!error && !data && <p className={styles.message}>Chargement…</p>}

      {data && rows.length === 0 && (
        <div className={styles.empty}>
          <p>{text.empty}</p>
          {mode === "tracking" && <ButtonLink href="/delegate">Déléguer une tâche</ButtonLink>}
        </div>
      )}

      {rows.length > 0 && (
        <ul className={styles.list}>
          {rows.map(({ task, offer }) => (
            <li key={task.id} className={styles.card}>
              <div className={styles.cardHead}>
                <div>
                  <h2 className={styles.cardTitle}>{task.name}</h2>
                  <p className={styles.meta}>
                    <span>
                      Offre : <Link href={`/dashboard/offers/${offer.id}`}>{offer.name}</Link>
                    </span>
                    <span>À rendre le {formatDate(task.deadline)}</span>
                    {task.budget && <span>Budget : {formatMoney(task.budget)}</span>}
                    {(task.attachments?.length ?? 0) > 0 && <span>{task.attachments?.length} pièce(s) jointe(s)</span>}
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
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
