"use client";
// ============================================================
// TasksBoard.tsx : "Suivi de tâches" et "Historiques".
// Même composant pour les deux pages, avec un `mode` :
//  - tracking : les tâches pas encore terminées
//  - history  : les tâches terminées
// Le contenu dépend du compte :
//  - client      : les tâches de ses offres
//  - prestataire : les tâches auxquelles il a postulé
// ============================================================

import { useCallback } from "react";
import { ButtonLink } from "@/components/Button";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Offer, Role, Task } from "@/lib/types";
import { useApi } from "@/lib/useApi";
import { useSession } from "@/lib/useSession";
import { StatusBadge } from "./StatusBadge";
import styles from "./dashboard.module.css";

type Row = { task: Task; offer: Offer };

// "Aplatit" les offres en une liste de lignes { tâche, offre }.
function toRows(offers: Offer[]): Row[] {
  return offers.flatMap((offer) => offer.tasks.map((task) => ({ task, offer })));
}

async function loadRows(role: Role): Promise<Row[]> {
  if (role === "client") return toRows(await api.listOffers());
  const [offers, applied] = await Promise.all([api.listPublicOffers(), api.listApplications()]);
  return toRows(offers).filter((row) => applied.includes(row.task.id));
}

const TEXTS = {
  tracking: {
    title: "Suivi de tâches",
    lead: "Les tâches en cours et celles qui attendent encore un collaborateur.",
    empty: { client: "Aucune tâche en cours. Déléguez votre première tâche pour la suivre ici.", freelancer: "Vous n'avez postulé à aucune tâche pour le moment." },
  },
  history: {
    title: "Historiques",
    lead: "Les tâches terminées.",
    empty: { client: "Aucune tâche terminée pour l'instant.", freelancer: "Aucune tâche terminée pour l'instant." },
  },
};

export function TasksBoard({ mode }: { mode: "tracking" | "history" }) {
  const { user } = useSession();
  const role: Role = user?.role ?? "client";
  const load = useCallback(() => loadRows(role), [role]);
  const { data, error } = useApi(load);

  const rows = (data ?? []).filter((row) => (mode === "history" ? row.task.status === "done" : row.task.status !== "done"));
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
          <p>{text.empty[role]}</p>
          {mode === "tracking" &&
            (role === "client" ? (
              <ButtonLink href="/delegate">Déléguer une tâche</ButtonLink>
            ) : (
              <ButtonLink href="/tasks">Chercher une tâche</ButtonLink>
            ))}
        </div>
      )}

      {rows.length > 0 && (
        <ul className={styles.list}>
          {rows.map(({ task, offer }) => (
            <li key={task.id} className={styles.card}>
              <div className={styles.cardHead}>
                <div>
                  <h2 className={styles.cardTitle}>{task.title}</h2>
                  <p className={styles.meta}>
                    <span>Offre : {offer.name}</span>
                    <span>À rendre le {formatDate(task.deadline)}</span>
                    {task.attachments.length > 0 && <span>{task.attachments.length} pièce(s) jointe(s)</span>}
                  </p>
                </div>
                <StatusBadge status={task.status} />
              </div>
              <ul className={styles.tags}>
                {task.skills.map((skill) => (
                  <li key={skill} className={styles.tag}>
                    {skill}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
