import { Injectable } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { ApiException, conflict, notFound } from '../common/api-exception';
import { dateToMonth, monthToDate } from '../common/mappers';
import { requireRole, SessionUser } from '../common/session';
import { DatabaseService } from '../database/database.service';
import { CvDto } from './profile.dto';

const MAX_JOB_PROFILES = 5; // RG-10

type Queryable = Pick<DatabaseService, 'query'> | PoolClient;

@Injectable()
export class ProfileService {
  constructor(private readonly db: DatabaseService) {}

  // ----- Profils métier -----

  async listJobProfiles(user: SessionUser) {
    requireRole(user, 'collaborator');
    const result = await this.db.query(
      `SELECT id, title, rank FROM identity.job_profiles WHERE collaborator_id = $1 ORDER BY rank`,
      [user.id],
    );
    return result.rows;
  }

  async addJobProfile(user: SessionUser, title: string) {
    requireRole(user, 'collaborator');
    return this.db.transaction(async (client) => {
      const existing = await client.query(
        `SELECT lower(title) AS title FROM identity.job_profiles WHERE collaborator_id = $1 FOR UPDATE`,
        [user.id],
      );
      if (existing.rows.length >= MAX_JOB_PROFILES) throw conflict('JOB_PROFILES_LIMIT');
      if (existing.rows.some((row) => row.title === title.trim().toLowerCase())) {
        throw new ApiException(409, 'JOB_PROFILE_ALREADY_EXISTS', [{ field: 'title', code: 'ALREADY_USED' }]);
      }
      const created = await client.query(
        `INSERT INTO identity.job_profiles (title, rank, collaborator_id)
         VALUES ($1, $2, $3) RETURNING id, title, rank`,
        [title.trim(), existing.rows.length + 1, user.id],
      );
      return created.rows[0];
    });
  }

  async deleteJobProfile(user: SessionUser, id: string) {
    requireRole(user, 'collaborator');
    await this.db.transaction(async (client) => {
      const deleted = await client.query(
        `DELETE FROM identity.job_profiles WHERE id = $1 AND collaborator_id = $2 RETURNING id`,
        [id, user.id],
      );
      if (!deleted.rows.length) throw notFound();
      // On garde des rangs continus (1, 2, 3…) : le premier est le titre affiché.
      await client.query(
        `UPDATE identity.job_profiles jp SET rank = r.new_rank
           FROM (SELECT id, row_number() OVER (ORDER BY rank) AS new_rank
                   FROM identity.job_profiles WHERE collaborator_id = $1) r
          WHERE jp.id = r.id`,
        [user.id],
      );
    });
  }

  // ----- CV -----

  async getCv(user: SessionUser) {
    requireRole(user, 'collaborator');
    // Pas encore de CV : un CV vide, pour que le formulaire s'affiche.
    return (await readCv(this.db, user.id)) ?? { function: '', biography: '', experiences: [], skills: [] };
  }

  async saveCv(user: SessionUser, dto: CvDto) {
    requireRole(user, 'collaborator');
    await this.db.transaction(async (client) => {
      const cv = await client.query(
        `INSERT INTO identity.cvs (function, biography, collaborator_id)
         VALUES ($1, $2, $3)
         ON CONFLICT (collaborator_id) DO UPDATE SET function = EXCLUDED.function, biography = EXCLUDED.biography
         RETURNING id`,
        [dto.function.trim(), dto.biography?.trim() || null, user.id],
      );
      const cvId = cv.rows[0].id;

      // Le formulaire envoie toujours la liste complète : on remplace.
      await client.query(`DELETE FROM identity.experiences WHERE cv_id = $1`, [cvId]);
      for (const [index, exp] of (dto.experiences ?? []).entries()) {
        if (exp.end_date && exp.end_date < exp.start_date) {
          throw new ApiException(422, 'VALIDATION_ERROR', [{ field: `experiences.${index}.end_date`, code: 'BEFORE_START' }]);
        }
        await client.query(
          `INSERT INTO identity.experiences (name, start_date, end_date, activity, cv_id) VALUES ($1, $2, $3, $4, $5)`,
          [exp.name.trim(), monthToDate(exp.start_date), exp.end_date ? monthToDate(exp.end_date) : null, exp.activity?.trim() || null, cvId],
        );
      }

      await client.query(`DELETE FROM identity.cv_skills WHERE cv_id = $1`, [cvId]);
      const seen = new Set<string>();
      for (const skill of dto.skills ?? []) {
        if (seen.has(skill.skill_id)) continue;
        seen.add(skill.skill_id);
        await client.query(
          `INSERT INTO identity.cv_skills (cv_id, skill_id, function) VALUES ($1, $2, $3)`,
          [cvId, skill.skill_id, skill.function?.trim() || null],
        );
      }
    });
    return readCv(this.db, user.id);
  }

  // ----- Profil public d'un collaborateur (vu par un délégueur) -----

  async publicProfile(viewer: SessionUser, userId: string, taskId?: string) {
    const found = await this.db.query(
      `SELECT u.id, u.first_name, u.last_name, u.email, u.phone_number,
              (SELECT title FROM identity.job_profiles jp WHERE jp.collaborator_id = u.id ORDER BY rank LIMIT 1) AS title,
              (SELECT count(*) FROM offer.task_applications ta JOIN offer.tasks t ON t.id = ta.task_id
                WHERE ta.collaborator_id = u.id AND ta.status = 'accepted' AND t.status IN ('validated','closed'))::int AS completed
         FROM identity.users u
         JOIN identity.collaborators c ON c.user_id = u.id
        WHERE u.id = $1`,
      [userId],
    );
    const row = found.rows[0];
    if (!row) throw notFound();

    const profile: Record<string, unknown> = {
      user_id: row.id,
      full_name: `${row.first_name} ${row.last_name}`,
      title: row.title ?? undefined,
      avatar_url: null,
      completed_tasks_count: row.completed,
      // Pas encore d'avis ni de suivi d'heures dans la base.
      recommendations_count: 0,
      hours_worked: 0,
      average_rating: null,
      reviews_count: 0,
      reviews: [],
      cv: (await readCv(this.db, userId)) ?? undefined,
    };

    if (taskId) {
      // Candidature de ce collaborateur sur une tâche du délégueur connecté.
      const application = await this.db.query(
        `SELECT ta.id, ta.status,
                (SELECT qa.score FROM offer.quiz_attempts qa JOIN offer.quizzes q ON q.id = qa.quiz_id
                  WHERE q.task_id = ta.task_id AND qa.collaborator_id = ta.collaborator_id
                  ORDER BY qa.started_at DESC LIMIT 1) AS score
           FROM offer.task_applications ta
           JOIN offer.tasks t ON t.id = ta.task_id
           JOIN offer.offers o ON o.id = t.offer_id
          WHERE ta.task_id = $1 AND ta.collaborator_id = $2 AND o.delegator_id = $3
            AND ta.status <> 'withdrawn'`,
        [taskId, userId, viewer.id],
      );
      const app = application.rows[0];
      profile.application_id = app?.id ?? null;
      profile.last_quiz_score = app?.score === null || app?.score === undefined ? null : Number(app.score);
      // Coordonnées seulement une fois le candidat retenu.
      if (app && ['selected', 'accepted'].includes(app.status)) {
        profile.email = row.email;
        profile.phone_number = row.phone_number;
      }
    }
    return profile;
  }
}

export async function readCv(db: Queryable, collaboratorId: string) {
  const cv = await db.query(`SELECT id, function, biography FROM identity.cvs WHERE collaborator_id = $1`, [collaboratorId]);
  const row = cv.rows[0];
  if (!row) return null;
  const [experiences, skills] = await Promise.all([
    db.query(
      `SELECT id, name, start_date, end_date, activity FROM identity.experiences WHERE cv_id = $1 ORDER BY start_date DESC`,
      [row.id],
    ),
    db.query(
      `SELECT cs.skill_id, s.name, cs.function FROM identity.cv_skills cs JOIN offer.skills s ON s.id = cs.skill_id
        WHERE cs.cv_id = $1 ORDER BY s.name`,
      [row.id],
    ),
  ]);
  return {
    function: row.function,
    biography: row.biography ?? '',
    experiences: experiences.rows.map((e) => ({
      id: e.id,
      name: e.name,
      start_date: dateToMonth(e.start_date),
      end_date: e.end_date ? dateToMonth(e.end_date) : null,
      activity: e.activity ?? '',
    })),
    skills: skills.rows.map((s) => ({ skill_id: s.skill_id, name: s.name, function: s.function ?? '' })),
  };
}
