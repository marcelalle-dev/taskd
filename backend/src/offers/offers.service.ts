import { Injectable } from '@nestjs/common';
import { ApiException, notFound } from '../common/api-exception';
import { iso, money, pageParams, toPage } from '../common/mappers';
import { requireRole, SessionUser } from '../common/session';
import { DatabaseService } from '../database/database.service';
import { TASK_COLUMNS, placesLeft, toTask } from '../tasks/task-views';
import { OfferDto } from './offers.dto';

// Statut affiché d'une offre, calculé à partir de published_at et des tâches :
//  - draft       : jamais publiée ;
//  - completed   : toutes ses tâches sont terminées (ou annulées) ;
//  - in_progress : au moins une tâche attribuée, en cours ou terminée ;
//  - pending     : publiée, en attente de candidats.
const OFFER_COLUMNS = `
  o.id, o.name, o.description, o.min_budget, o.max_budget, o.currency, o.created_at, o.delegator_id,
  (SELECT count(*) FROM offer.tasks t WHERE t.offer_id = o.id)::int AS tasks_count,
  (SELECT count(*) FROM offer.task_applications ta JOIN offer.tasks t ON t.id = ta.task_id
    WHERE t.offer_id = o.id AND ta.status <> 'withdrawn')::int AS applications_count,
  (SELECT min(t.deadline) FROM offer.tasks t
    WHERE t.offer_id = o.id AND t.status NOT IN ('validated','closed','cancelled')) AS nearest_deadline,
  COALESCE((SELECT json_agg(DISTINCT jsonb_build_object('id', s.id, 'name', s.name))
              FROM offer.tasks t JOIN offer.task_skills ts ON ts.task_id = t.id
              JOIN offer.skills s ON s.id = ts.skill_id
             WHERE t.offer_id = o.id), '[]') AS skills,
  CASE
    WHEN o.published_at IS NULL THEN 'draft'
    WHEN EXISTS (SELECT 1 FROM offer.tasks t WHERE t.offer_id = o.id)
     AND NOT EXISTS (SELECT 1 FROM offer.tasks t WHERE t.offer_id = o.id
                      AND t.status NOT IN ('validated','closed','cancelled')) THEN 'completed'
    WHEN EXISTS (SELECT 1 FROM offer.tasks t WHERE t.offer_id = o.id
                  AND t.status IN ('assigned','in_progress','delivered','disputed','validated','closed')) THEN 'in_progress'
    ELSE 'pending'
  END AS status`;

type Row = Record<string, any>;

function toSummary(row: Row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? undefined,
    status: row.status,
    budget: money(row.min_budget, row.max_budget, row.currency),
    skills: row.skills,
    nearest_deadline: row.nearest_deadline ? iso(row.nearest_deadline) : null,
    tasks_count: row.tasks_count,
    applications_count: row.applications_count,
    created_at: iso(row.created_at),
  };
}

function checkBudget(budget: { min: number; max: number }, field = 'budget.max') {
  if (budget.max <= budget.min) throw new ApiException(422, 'VALIDATION_ERROR', [{ field, code: 'MUST_EXCEED_MIN' }]);
}

@Injectable()
export class OffersService {
  constructor(private readonly db: DatabaseService) {}

  async listMine(user: SessionUser, query: { q?: string; status?: string; page?: string; page_size?: string }) {
    requireRole(user, 'delegator');
    const { page, pageSize, offset } = pageParams(query.page, query.page_size);
    const result = await this.db.query(
      `WITH mine AS (
         SELECT ${OFFER_COLUMNS} FROM offer.offers o
          WHERE o.delegator_id = $1 AND o.deleted_at IS NULL)
       SELECT *, count(*) OVER () AS total FROM mine
        WHERE ($2::text IS NULL OR name ILIKE '%' || $2 || '%' OR description ILIKE '%' || $2 || '%')
          AND ($3::text IS NULL OR status = $3)
        ORDER BY created_at DESC
        LIMIT $4 OFFSET $5`,
      [user.id, query.q?.trim() || null, query.status || null, pageSize, offset],
    );
    const total = result.rows.length ? Number(result.rows[0].total) : 0;
    return toPage(result.rows.map(toSummary), total, page, pageSize);
  }

  async create(user: SessionUser, dto: OfferDto) {
    requireRole(user, 'delegator');
    checkBudget(dto.budget);
    const created = await this.db.query(
      `INSERT INTO offer.offers (name, description, min_budget, max_budget, currency, delegator_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [dto.name.trim(), dto.description?.trim() || null, dto.budget.min, dto.budget.max, dto.budget.currency ?? 'XOF', user.id],
    );
    return this.get(user, created.rows[0].id);
  }

  async get(user: SessionUser, offerId: string) {
    const offer = await this.db.query(
      `SELECT ${OFFER_COLUMNS} FROM offer.offers o WHERE o.id = $1 AND o.deleted_at IS NULL`,
      [offerId],
    );
    const row = offer.rows[0];
    if (!row || row.delegator_id !== user.id) throw notFound();

    const tasks = await this.db.query(
      `SELECT ${TASK_COLUMNS} FROM offer.tasks t JOIN offer.offers o ON o.id = t.offer_id
        WHERE t.offer_id = $1 ORDER BY t.created_at`,
      [offerId],
    );
    // Alerte si la somme des budgets max des tâches (× places) dépasse le budget de l'offre.
    const committed = tasks.rows.reduce((sum, t) => sum + Number(t.max_budget) * Number(t.places_count), 0);
    return {
      ...toSummary(row),
      tasks: tasks.rows.map(toTask),
      available_tasks_count: tasks.rows.filter(
        (t) => ['published', 'selecting'].includes(t.status) && placesLeft(t) > 0,
      ).length,
      budget_warning: committed > Number(row.max_budget),
    };
  }

  async update(user: SessionUser, offerId: string, dto: OfferDto) {
    await this.get(user, offerId); // existe et appartient au délégueur
    checkBudget(dto.budget);
    await this.db.query(
      `UPDATE offer.offers SET name = $2, description = $3, min_budget = $4, max_budget = $5, currency = $6
        WHERE id = $1`,
      [offerId, dto.name.trim(), dto.description?.trim() || null, dto.budget.min, dto.budget.max, dto.budget.currency ?? 'XOF'],
    );
    return this.get(user, offerId);
  }

  // Publie l'offre et toutes ses tâches brouillon complètes (au moins une compétence).
  async publish(user: SessionUser, offerId: string) {
    const offer = await this.get(user, offerId);
    await this.db.transaction(async (client) => {
      const published = await client.query(
        `UPDATE offer.tasks t SET status = 'published'
          WHERE t.offer_id = $1 AND t.status = 'draft' AND t.deadline > now()
            AND EXISTS (SELECT 1 FROM offer.task_skills ts WHERE ts.task_id = t.id)
          RETURNING id`,
        [offerId],
      );
      const alreadyOpen = offer.tasks.some((t) => t.status !== 'draft');
      if (!published.rows.length && !alreadyOpen) {
        throw new ApiException(422, 'VALIDATION_ERROR', [{ field: 'tasks', code: 'NO_PUBLISHABLE_TASK' }]);
      }
      await client.query(`UPDATE offer.offers SET published_at = COALESCE(published_at, now()) WHERE id = $1`, [offerId]);
    });
    return this.get(user, offerId);
  }
}
