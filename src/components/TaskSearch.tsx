"use client";
// ============================================================
// TaskSearch.tsx : "Chercher une tâche" — les tâches ouvertes,
// filtrables, avec un bouton "Postuler".
//  - visiteur    : "Postuler" mène à l'inscription
//  - prestataire : la candidature est envoyée
//  - client      : pas de bouton (un client ne postule pas)
// ============================================================

import { useState } from "react";
import { Button, ButtonLink } from "@/components/Button";
import { SearchIcon } from "@/components/Icons";
import { api, errorMessage } from "@/lib/api";
import { formatBudget, formatDate } from "@/lib/format";
import { useApi } from "@/lib/useApi";
import { useSession } from "@/lib/useSession";
import styles from "@/components/dashboard/dashboard.module.css";

async function loadAll() {
  const [offers, applied] = await Promise.all([api.listPublicOffers(), api.listApplications()]);
  // Une ligne par tâche ouverte, avec son offre (pour afficher le budget).
  const rows = offers.flatMap((offer) =>
    offer.tasks.filter((task) => task.status === "open").map((task) => ({ task, offer })),
  );
  return { rows, applied };
}

const normalize = (text: string) => text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export function TaskSearch() {
  const { user } = useSession();
  // loadAll est définie hors du composant : elle ne change jamais, pas besoin de useCallback.
  const { data, error } = useApi(loadAll);
  const [query, setQuery] = useState("");
  // Candidatures envoyées pendant cette visite (en plus de celles déjà connues).
  const [justApplied, setJustApplied] = useState<string[]>([]);
  const [sending, setSending] = useState<string | null>(null);
  const [applyError, setApplyError] = useState<string | null>(null);

  const applied = [...(data?.applied ?? []), ...justApplied];
  const q = normalize(query.trim());
  const rows = (data?.rows ?? []).filter(({ task, offer }) =>
    normalize([task.title, task.description, offer.name, ...task.skills].join(" ")).includes(q),
  );

  async function apply(taskId: string) {
    setSending(taskId);
    setApplyError(null);
    try {
      await api.applyToTask(taskId);
      setJustApplied([...justApplied, taskId]);
    } catch (err) {
      setApplyError(errorMessage(err));
    } finally {
      setSending(null);
    }
  }

  return (
    <div className={`container ${styles.page}`}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Chercher une tâche</h1>
          <p className={styles.lead}>Relevez les défis et surpassez-vous en compétences.</p>
        </div>
        <div className={styles.search}>
          <SearchIcon size={18} />
          <label htmlFor="task-search" className="sr-only">
            Rechercher une tâche
          </label>
          <input
            id="task-search"
            type="search"
            placeholder="Titre, compétence, offre…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </header>

      {error && <p className={`${styles.message} ${styles.error}`}>{error}</p>}
      {!error && !data && <p className={styles.message}>Chargement…</p>}
      {applyError && (
        <p role="alert" className={`${styles.message} ${styles.error}`}>
          {applyError}
        </p>
      )}
      {data && rows.length === 0 && <p className={styles.message}>Aucune tâche ne correspond à votre recherche.</p>}

      <ul className={styles.list}>
        {rows.map(({ task, offer }) => (
          <li key={task.id} className={styles.card}>
            <div className={styles.cardHead}>
              <div>
                <h2 className={styles.cardTitle}>{task.title}</h2>
                <p className={styles.meta}>
                  <span>{offer.name}</span>
                  <span>Budget : {formatBudget(offer.budgetMin, offer.budgetMax, offer.currency)}</span>
                  <span>À rendre le {formatDate(task.deadline)}</span>
                </p>
              </div>
              {!user && (
                <ButtonLink href="/register" size="sm">
                  Postuler
                </ButtonLink>
              )}
              {user?.role === "freelancer" &&
                (applied.includes(task.id) ? (
                  <span className={`${styles.badge} ${styles.badgeDone}`}>Candidature envoyée</span>
                ) : (
                  <Button size="sm" onClick={() => apply(task.id)} disabled={sending !== null}>
                    {sending === task.id ? "Envoi…" : "Postuler"}
                  </Button>
                ))}
            </div>
            <p className={styles.description}>{task.description}</p>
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
    </div>
  );
}
