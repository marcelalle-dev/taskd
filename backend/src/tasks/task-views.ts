import { FILE_TYPES, iso, levelToApi, money, taskStatusToApi } from '../common/mappers';

// Colonnes communes à toutes les lectures de tâches (alias t = offer.tasks, o = offer.offers).
export const TASK_COLUMNS = `
  t.id, t.offer_id, t.name, t.description, t.deadline, t.status, t.required_level,
  t.min_budget, t.max_budget, t.places_count, o.currency, o.delegator_id,
  (SELECT count(*) FROM offer.task_applications ta
    WHERE ta.task_id = t.id AND ta.status NOT IN ('withdrawn'))::int AS applications_count,
  (SELECT count(*) FROM offer.task_applications ta
    WHERE ta.task_id = t.id AND ta.status = 'accepted')::int AS accepted_count,
  EXISTS (SELECT 1 FROM offer.quizzes q WHERE q.task_id = t.id) AS has_quiz,
  (SELECT count(*) FROM offer.questions qq JOIN offer.quizzes q ON q.id = qq.quiz_id
    WHERE q.task_id = t.id)::int AS quiz_questions_count,
  COALESCE((SELECT json_agg(json_build_object('id', s.id, 'name', s.name) ORDER BY s.name)
              FROM offer.task_skills ts JOIN offer.skills s ON s.id = ts.skill_id
             WHERE ts.task_id = t.id), '[]') AS skills,
  COALESCE((SELECT json_agg(json_build_object('id', f.id, 'name', f.name, 'type', f.type, 'size', f.size)
                            ORDER BY f.created_at)
              FROM offer.files f WHERE f.task_id = t.id), '[]') AS attachments`;

type Row = Record<string, any>;

export function attachments(row: Row) {
  return (row.attachments as Row[]).map((f) => ({
    id: f.id,
    name: f.name,
    type: FILE_TYPES[f.type] ?? 'application/octet-stream',
    size: Number(f.size),
  }));
}

export function placesLeft(row: Row): number {
  return Math.max(0, Number(row.places_count) - Number(row.accepted_count));
}

// Forme "Task" du contrat (vue du délégueur propriétaire).
export function toTask(row: Row) {
  return {
    id: row.id,
    offer_id: row.offer_id,
    name: row.name,
    description: row.description,
    deadline: iso(row.deadline),
    status: taskStatusToApi(row.status),
    required_level: levelToApi(row.required_level),
    budget: money(row.min_budget, row.max_budget, row.currency),
    places_count: Number(row.places_count),
    places_left: placesLeft(row),
    skills: row.skills,
    attachments: attachments(row),
    has_quiz: row.has_quiz,
    applications_count: row.applications_count,
  };
}

// Forme "OpenTaskSummary" (vue du collaborateur) : description tronquée.
export function toOpenTaskSummary(row: Row) {
  const description: string = row.description;
  return {
    id: row.id,
    name: row.name,
    description: description.length > 200 ? `${description.slice(0, 197)}…` : description,
    skills: row.skills,
    budget: money(row.min_budget, row.max_budget, row.currency),
    deadline: iso(row.deadline),
    delegator_name: row.delegator_name,
    already_applied: row.already_applied,
  };
}

export function toOpenTaskDetail(row: Row) {
  return {
    ...toOpenTaskSummary(row),
    description: row.description, // complète ici
    required_level: levelToApi(row.required_level),
    places_left: placesLeft(row),
    attachments: attachments(row),
    has_quiz: row.has_quiz,
    quiz_questions_count: row.quiz_questions_count,
    // Les avis ne sont pas encore gérés par la base.
    delegator_average_rating: null,
    delegator_reviews_count: 0,
    delegator_reviews: [],
  };
}
