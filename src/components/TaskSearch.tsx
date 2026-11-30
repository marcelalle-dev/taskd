"use client";
// ============================================================
// TaskSearch.tsx : "Chercher une tâche" (GET /open-tasks).
// Seulement les tâches publiées, non annulées, non échues, avec une place.
// Recherche texte (q) et filtre par compétences (skill_ids, "au moins une").
//
// La route exige une session : un visiteur voit une invitation à se
// connecter. Un délégueur n'a pas à postuler : on lui propose de basculer.
// ============================================================

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ButtonLink } from "@/components/Button";
import { CloseIcon, SearchIcon } from "@/components/Icons";
import { Pagination } from "@/components/Pagination";
import { api } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import type { Skill } from "@/lib/types";
import { useApi } from "@/lib/useApi";
import { useSession } from "@/lib/useSession";
import styles from "@/components/dashboard/dashboard.module.css";

export function TaskSearch() {
  const { user, role, ready } = useSession();

  if (!ready) return <p className={styles.message}>Chargement…</p>;
  if (!user) {
    return (
      <div className={`container ${styles.page}`}>
        <h1 className={styles.title}>Chercher une tâche</h1>
        <div className={styles.empty}>
          <p>Connectez-vous ou créez un compte collaborateur pour voir les tâches ouvertes et postuler.</p>
          <ButtonLink href="/login?redirect=/tasks">Se connecter</ButtonLink>{" "}
          <ButtonLink href="/register" variant="outline">
            S&apos;inscrire
          </ButtonLink>
        </div>
      </div>
    );
  }
  return <OpenTasks canApply={role === "collaborator"} />;
}

const loadSkills = () => api.listSkills();

function OpenTasks({ canApply }: { canApply: boolean }) {
  const [query, setQuery] = useState("");
  const [q, setQ] = useState(""); // valeur envoyée à l'API (après une courte pause de frappe)
  const [skills, setSkills] = useState<Skill[]>([]);
  const [page, setPage] = useState(1);

  // On attend 400 ms sans frappe avant d'interroger l'API.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQ(query.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [query]);

  const skillIds = skills.map((s) => s.id).join(",");
  const load = useCallback(
    () => api.listOpenTasks({ q: q || undefined, skill_ids: skillIds ? skillIds.split(",") : undefined, page, page_size: 10 }),
    [q, skillIds, page],
  );
  const { data, error } = useApi(load);
  const { data: allSkills } = useApi(loadSkills);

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
            placeholder="Titre, description…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </header>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center", marginBottom: "1.5rem" }}>
        <label htmlFor="skill-filter">Compétence :</label>
        <select
          id="skill-filter"
          value=""
          onChange={(event) => {
            const skill = allSkills?.find((s) => s.id === event.target.value);
            if (skill && !skills.some((s) => s.id === skill.id)) {
              setSkills([...skills, skill]);
              setPage(1);
            }
          }}
        >
          <option value="">Ajouter un filtre…</option>
          {(allSkills ?? [])
            .filter((s) => !skills.some((chosen) => chosen.id === s.id))
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
        </select>
        {skills.map((skill) => (
          <span key={skill.id} className={styles.tag}>
            {skill.name}{" "}
            <button
              type="button"
              aria-label={`Retirer le filtre ${skill.name}`}
              onClick={() => {
                setSkills(skills.filter((s) => s.id !== skill.id));
                setPage(1);
              }}
              style={{ border: 0, background: "none", cursor: "pointer" }}
            >
              <CloseIcon size={12} />
            </button>
          </span>
        ))}
      </div>

      {!canApply && (
        <p className={styles.message}>
          Vous naviguez en délégueur : passez en collaborateur (menu du compte) pour postuler.
        </p>
      )}
      {error && <p className={`${styles.message} ${styles.error}`}>{error}</p>}
      {!error && !data && <p className={styles.message}>Chargement…</p>}
      {data && data.items.length === 0 && <p className={styles.message}>Aucune tâche ne correspond à votre recherche.</p>}

      <ul className={styles.list}>
        {data?.items.map((task) => (
          <li key={task.id} className={styles.card}>
            <div className={styles.cardHead}>
              <div>
                <h2 className={styles.cardTitle}>
                  <Link href={`/tasks/${task.id}`}>{task.name}</Link>
                </h2>
                <p className={styles.meta}>
                  <span>Par {task.delegator_name}</span>
                  <span>Budget : {formatMoney(task.budget)}</span>
                  <span>À rendre le {formatDate(task.deadline)}</span>
                </p>
              </div>
              {task.already_applied ? (
                <span className={`${styles.badge} ${styles.badgeDone}`}>Candidature envoyée</span>
              ) : (
                <ButtonLink href={`/tasks/${task.id}`} size="sm">
                  {canApply ? "Voir et postuler" : "Voir"}
                </ButtonLink>
              )}
            </div>
            <p className={styles.description}>{task.description}</p>
            <ul className={styles.tags}>
              {task.skills.map((skill) => (
                <li key={skill.id} className={styles.tag}>
                  {skill.name}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>

      {data && <Pagination data={data} onChange={setPage} />}
    </div>
  );
}
