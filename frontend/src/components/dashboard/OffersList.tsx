"use client";
// ============================================================
// OffersList.tsx : "Mes offres" (GET /me/offers), du plus récent au
// plus ancien, 5 par page, avec recherche et filtre par statut.
// Un clic sur une offre ouvre son détail et ses tâches.
// ============================================================

import Link from "next/link";
import { useCallback, useState } from "react";
import { ButtonLink } from "@/components/Button";
import { PlusIcon, SearchIcon } from "@/components/Icons";
import { Pagination } from "@/components/Pagination";
import { api } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import type { OfferStatus } from "@/lib/types";
import { useApi } from "@/lib/useApi";
import { OfferStatusBadge } from "./StatusBadge";
import styles from "./dashboard.module.css";

const STATUS_OPTIONS: { value: OfferStatus | ""; label: string }[] = [
  { value: "", label: "Tous les statuts" },
  { value: "draft", label: "Brouillons" },
  { value: "pending", label: "En attente" },
  { value: "in_progress", label: "En cours" },
  { value: "completed", label: "Terminées" },
];

export function OffersList() {
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<OfferStatus | "">("");

  // La recherche n'est envoyée qu'à partir de 2 caractères (règle du contrat).
  const q = query.trim().length >= 2 ? query.trim() : undefined;
  const load = useCallback(
    () => api.listMyOffers({ q, status: status || undefined, page, page_size: 5 }),
    [q, status, page],
  );
  const { data, error } = useApi(load);
  const offers = data?.items;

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

      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", marginBottom: "1.5rem" }}>
        <div className={styles.search}>
          <SearchIcon size={18} />
          <label htmlFor="offer-search" className="sr-only">
            Rechercher une offre
          </label>
          <input
            id="offer-search"
            type="search"
            placeholder="Nom ou description (2 caractères min.)"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
          />
        </div>
        <label className="sr-only" htmlFor="offer-status">
          Filtrer par statut
        </label>
        <select
          id="offer-status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as OfferStatus | "");
            setPage(1);
          }}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {error && <p className={`${styles.message} ${styles.error}`}>{error}</p>}
      {!error && offers === undefined && <p className={styles.message}>Chargement…</p>}

      {offers?.length === 0 && (
        <div className={styles.empty}>
          <p>
            {q || status
              ? "Aucune offre ne correspond à votre recherche."
              : "Vous n'avez encore créé aucune offre. Commencez par en créer une, puis associez-y vos tâches."}
          </p>
          {!q && !status && <ButtonLink href="/delegate">Déléguer une tâche</ButtonLink>}
        </div>
      )}

      {offers && offers.length > 0 && (
        <ul className={styles.list}>
          {offers.map((offer) => (
            <li key={offer.id} className={styles.card}>
              <div className={styles.cardHead}>
                <div>
                  <h2 className={styles.cardTitle}>
                    <Link href={`/dashboard/offers/${offer.id}`}>{offer.name}</Link>
                  </h2>
                  <p className={styles.meta}>
                    <span>Budget : {formatMoney(offer.budget)}</span>
                    <span>Créée le {formatDate(offer.created_at)}</span>
                    <span>
                      {offer.tasks_count} tâche{offer.tasks_count > 1 ? "s" : ""}
                    </span>
                    <span>
                      {offer.applications_count} candidature{offer.applications_count > 1 ? "s" : ""}
                    </span>
                    {offer.nearest_deadline && <span>Prochaine échéance : {formatDate(offer.nearest_deadline)}</span>}
                  </p>
                </div>
                <OfferStatusBadge status={offer.status} />
              </div>
              {offer.skills && offer.skills.length > 0 && (
                <ul className={styles.tags}>
                  {offer.skills.map((skill) => (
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

      {data && <Pagination data={data} onChange={setPage} />}
    </div>
  );
}
