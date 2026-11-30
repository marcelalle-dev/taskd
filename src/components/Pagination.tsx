// ============================================================
// Pagination.tsx : boutons "Précédente / Suivante" pour une réponse
// paginée de l'API ({ page, page_size, total, has_more }).
// ============================================================

import { Button } from "@/components/Button";
import type { Page } from "@/lib/types";

type PaginationProps = {
  data: Pick<Page<unknown>, "page" | "page_size" | "total" | "has_more">;
  onChange: (page: number) => void;
};

export function Pagination({ data, onChange }: PaginationProps) {
  // Réponse inattendue (champs absents) : on n'affiche rien plutôt que "NaN".
  if (!Number.isFinite(data.total) || !Number.isFinite(data.page_size) || data.page_size < 1) return null;
  const pages = Math.max(1, Math.ceil(data.total / data.page_size));
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" style={{ display: "flex", gap: "1rem", alignItems: "center", marginTop: "1.5rem" }}>
      <Button size="sm" variant="outline" disabled={data.page <= 1} onClick={() => onChange(data.page - 1)}>
        Précédente
      </Button>
      <span>
        Page {data.page} sur {pages}
      </span>
      <Button size="sm" variant="outline" disabled={!data.has_more} onClick={() => onChange(data.page + 1)}>
        Suivante
      </Button>
    </nav>
  );
}
