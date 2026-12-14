// ------------------------------------------------------------------
// Correspondances entre les valeurs de la base (migrations 001-005)
// et celles du contrat OpenAPI suivi par le frontend.
// ------------------------------------------------------------------

export type Level = 'beginner' | 'intermediate' | 'advanced' | 'expert';
export type TaskStatus =
  | 'draft'
  | 'published'
  | 'assigned'
  | 'in_progress'
  | 'delivered'
  | 'completed'
  | 'cancelled'
  | 'disputed';

// La base dit "confirmed", le contrat dit "advanced".
export function levelToApi(level: string | null | undefined): Level | undefined {
  if (!level) return undefined;
  return (level === 'confirmed' ? 'advanced' : level) as Level;
}
export function levelToDb(level: Level): string {
  return level === 'advanced' ? 'confirmed' : level;
}

// La base a plus d'états que le contrat : on les regroupe.
export function taskStatusToApi(status: string): TaskStatus {
  switch (status) {
    case 'selecting':
      return 'published';
    case 'validated':
    case 'closed':
      return 'completed';
    default:
      return status as TaskStatus;
  }
}

export type Money = { currency: string; min: number; max: number };

// bigint PostgreSQL -> string avec node-pg : on repasse en nombre (montants entiers XOF).
export function money(min: unknown, max: unknown, currency?: string | null): Money {
  return { currency: currency ?? 'XOF', min: Number(min), max: Number(max) };
}

export type Page<T> = { items: T[]; page: number; page_size: number; total: number; has_more: boolean };

// Lit ?page=&page_size= avec des bornes raisonnables.
export function pageParams(page?: string, pageSize?: string) {
  const p = Math.max(1, Number.parseInt(page ?? '1', 10) || 1);
  const size = Math.min(50, Math.max(1, Number.parseInt(pageSize ?? '10', 10) || 10));
  return { page: p, pageSize: size, offset: (p - 1) * size };
}

export function toPage<T>(items: T[], total: number, page: number, pageSize: number): Page<T> {
  return { items, page, page_size: pageSize, total, has_more: page * pageSize < total };
}

export function iso(value: unknown): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

// "2024-03-01" (date) <-> "2024-03" (contrat, AAAA-MM)
export function monthToDate(month: string): string {
  return `${month}-01`;
}
// node-pg lit une colonne DATE comme minuit HEURE LOCALE : passer par toISOString()
// (UTC) ferait reculer d'un mois "2023-01-01" sur un serveur à l'heure de Cotonou.
export function dateToMonth(value: unknown): string {
  if (value instanceof Date) {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}`;
  }
  return String(value).slice(0, 7);
}

// Types de fichiers acceptés (CHECK de offer.files) et leur type MIME.
export const FILE_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};
