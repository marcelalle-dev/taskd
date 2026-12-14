import { Injectable } from '@nestjs/common';
import { ApiException, conflict, invalid, notFound } from '../common/api-exception';
import { iso } from '../common/mappers';
import { requireRole, SessionUser } from '../common/session';
import { DatabaseService } from '../database/database.service';
import { QuizzesService } from '../quizzes/quizzes.service';
import { TasksService } from '../tasks/tasks.service';

// Délai laissé au candidat retenu pour confirmer.
const RESPOND_HOURS = 48;

type Row = Record<string, any>;

// Cycle de vie d'une candidature :
//   pending_quiz --(test terminé)--> submitted --(délégueur accepte)--> selected
//   selected --(candidat confirme)--> accepted | --(candidat refuse)--> declined
//   submitted/selected --(délégueur refuse)--> rejected ; tout état ouvert --(retrait)--> withdrawn
const APPLICATION_COLUMNS = `
  ta.id, ta.task_id, ta.status, ta.motivation_message, ta.applied_at, ta.agreed_amount, ta.respond_before,
  ta.collaborator_id,
  (SELECT qa.score FROM offer.quiz_attempts qa JOIN offer.quizzes q ON q.id = qa.quiz_id
    WHERE q.task_id = ta.task_id AND qa.collaborator_id = ta.collaborator_id
    ORDER BY qa.started_at DESC LIMIT 1) AS quiz_score,
  u.first_name || ' ' || u.last_name AS full_name,
  (SELECT title FROM identity.job_profiles jp WHERE jp.collaborator_id = ta.collaborator_id ORDER BY rank LIMIT 1) AS title,
  (SELECT left(cv.biography, 160) FROM identity.cvs cv WHERE cv.collaborator_id = ta.collaborator_id) AS bio_excerpt`;

function toApplication(row: Row) {
  return {
    id: row.id,
    task_id: row.task_id,
    status: row.status,
    motivation_message: row.motivation_message,
    applied_at: iso(row.applied_at),
    quiz_score: row.quiz_score === null || row.quiz_score === undefined ? null : Number(row.quiz_score),
    agreed_amount: row.agreed_amount === null ? null : Number(row.agreed_amount),
    respond_before: row.respond_before ? iso(row.respond_before) : null,
    candidate: {
      user_id: row.collaborator_id,
      full_name: row.full_name,
      title: row.title ?? undefined,
      avatar_url: null,
      average_rating: null,
      reviews_count: 0,
      bio_excerpt: row.bio_excerpt ?? undefined,
    },
  };
}

@Injectable()
export class ApplicationsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly tasks: TasksService,
    private readonly quizzes: QuizzesService,
  ) {}

  // ----- Côté candidat -----

  async apply(user: SessionUser, taskId: string, motivation?: string) {
    requireRole(user, 'collaborator');
    const hasCv = await this.db.query(`SELECT 1 FROM identity.cvs WHERE collaborator_id = $1`, [user.id]);
    if (!hasCv.rows.length) throw new ApiException(403, 'PROFILE_INCOMPLETE');

    return this.db.transaction(async (client) => {
      // FOR UPDATE : deux candidatures simultanées ne peuvent pas dépasser les places.
      const found = await client.query(
        `SELECT t.id, t.status, t.deadline, t.places_count, o.delegator_id, o.deleted_at,
                (SELECT q.id FROM offer.quizzes q WHERE q.task_id = t.id) AS quiz_id
           FROM offer.tasks t JOIN offer.offers o ON o.id = t.offer_id
          WHERE t.id = $1
            FOR UPDATE OF t`,
        [taskId],
      );
      const task = found.rows[0];
      if (!task || task.deleted_at) throw notFound();
      if (task.delegator_id === user.id) throw new ApiException(403, 'OWN_TASK');
      if (!['published', 'selecting'].includes(task.status) || new Date(task.deadline) <= new Date()) {
        throw conflict('TASK_NOT_OPEN');
      }
      const accepted = await client.query(
        `SELECT count(*)::int AS n FROM offer.task_applications WHERE task_id = $1 AND status = 'accepted'`,
        [taskId],
      );
      if (accepted.rows[0].n >= task.places_count) throw conflict('NO_PLACES_LEFT');
      const already = await client.query(
        `SELECT 1 FROM offer.task_applications WHERE task_id = $1 AND collaborator_id = $2 AND status <> 'withdrawn'`,
        [taskId, user.id],
      );
      if (already.rows.length) throw conflict('ALREADY_APPLIED');

      const created = await client.query(
        `INSERT INTO offer.task_applications (task_id, collaborator_id, status, motivation_message)
         VALUES ($1, $2, $3, $4) RETURNING id`,
        [taskId, user.id, task.quiz_id ? 'pending_quiz' : 'submitted', motivation?.trim() || null],
      );
      const quizAttempt = task.quiz_id ? await this.quizzes.createAttempt(client, task.quiz_id, user.id, taskId) : null;
      const application = await client.query(
        `SELECT ${APPLICATION_COLUMNS} FROM offer.task_applications ta
           JOIN identity.users u ON u.id = ta.collaborator_id WHERE ta.id = $1`,
        [created.rows[0].id],
      );
      return { application: toApplication(application.rows[0]), quiz_attempt: quizAttempt };
    });
  }

  async withdraw(user: SessionUser, applicationId: string) {
    const updated = await this.db.query(
      `UPDATE offer.task_applications SET status = 'withdrawn', withdrawn_at = now()
        WHERE id = $1 AND collaborator_id = $2 AND status IN ('pending_quiz','submitted','selected')
        RETURNING id`,
      [applicationId, user.id],
    );
    if (!updated.rows.length) await this.explainMissing(applicationId, { collaboratorId: user.id });
  }

  // Le candidat retenu confirme ou décline, avant respond_before.
  async respond(user: SessionUser, applicationId: string, decision: 'accept' | 'decline') {
    return this.db.transaction(async (client) => {
      const found = await client.query(
        `SELECT ta.*, t.places_count FROM offer.task_applications ta JOIN offer.tasks t ON t.id = ta.task_id
          WHERE ta.id = $1 AND ta.collaborator_id = $2 FOR UPDATE OF ta, t`,
        [applicationId, user.id],
      );
      const app = found.rows[0];
      if (!app) throw notFound();
      if (app.status !== 'selected') throw conflict('APPLICATION_NOT_SELECTED');
      if (app.respond_before && new Date(app.respond_before) < new Date()) throw conflict('SELECTION_EXPIRED');

      if (decision === 'decline') {
        await client.query(
          `UPDATE offer.task_applications SET status = 'declined', responded_at = now() WHERE id = $1`,
          [applicationId],
        );
      } else {
        const accepted = await client.query(
          `SELECT count(*)::int AS n FROM offer.task_applications WHERE task_id = $1 AND status = 'accepted'`,
          [app.task_id],
        );
        if (accepted.rows[0].n >= app.places_count) throw conflict('NO_PLACES_LEFT');
        await client.query(
          `UPDATE offer.task_applications SET status = 'accepted', responded_at = now() WHERE id = $1`,
          [applicationId],
        );
        // Dernière place prise : la tâche est attribuée.
        if (accepted.rows[0].n + 1 >= app.places_count) {
          await client.query(`UPDATE offer.tasks SET status = 'assigned' WHERE id = $1`, [app.task_id]);
        }
      }
      return this.read(client, applicationId);
    });
  }

  // ----- Côté délégueur -----

  async listForTask(user: SessionUser, taskId: string, includeRejected: boolean) {
    await this.tasks.ownedRow(user, taskId);
    const result = await this.db.query(
      `SELECT ${APPLICATION_COLUMNS} FROM offer.task_applications ta
         JOIN identity.users u ON u.id = ta.collaborator_id
        WHERE ta.task_id = $1
          AND ta.status <> 'withdrawn'
          AND ($2 OR ta.status NOT IN ('rejected','declined','expired'))
        ORDER BY ta.applied_at`,
      [taskId, includeRejected],
    );
    return result.rows.map(toApplication);
  }

  async accept(user: SessionUser, applicationId: string, agreedAmount: number) {
    const app = await this.ownedApplication(user, applicationId);
    if (app.status !== 'submitted') throw conflict('APPLICATION_NOT_SUBMITTED');
    if (agreedAmount < Number(app.min_budget) || agreedAmount > Number(app.max_budget)) {
      throw invalid('agreed_amount', 'OUT_OF_BUDGET');
    }
    await this.db.query(
      `UPDATE offer.task_applications
          SET status = 'selected', agreed_amount = $2, decided_at = now(),
              respond_before = now() + make_interval(hours => $3)
        WHERE id = $1`,
      [applicationId, agreedAmount, RESPOND_HOURS],
    );
    return this.read(this.db, applicationId);
  }

  async reject(user: SessionUser, applicationId: string, reason?: string) {
    const app = await this.ownedApplication(user, applicationId);
    if (!['pending_quiz', 'submitted', 'selected'].includes(app.status)) throw conflict('APPLICATION_CLOSED');
    await this.db.query(
      `UPDATE offer.task_applications SET status = 'rejected', rejection_reason = $2, decided_at = now() WHERE id = $1`,
      [applicationId, reason?.trim() || null],
    );
    return this.read(this.db, applicationId);
  }

  // Nouveau passage du test : nouvelle tentative, la candidature attend de nouveau le test.
  async retest(user: SessionUser, applicationId: string) {
    const app = await this.ownedApplication(user, applicationId);
    if (!['submitted', 'pending_quiz'].includes(app.status)) throw conflict('APPLICATION_CLOSED');
    if (!app.quiz_id) throw conflict('TASK_HAS_NO_QUIZ');
    await this.db.transaction(async (client) => {
      await this.quizzes.createAttempt(client, app.quiz_id, app.collaborator_id, app.task_id);
      await client.query(`UPDATE offer.task_applications SET status = 'pending_quiz' WHERE id = $1`, [applicationId]);
    });
  }

  // ----- Utilitaires -----

  private async ownedApplication(user: SessionUser, applicationId: string) {
    const found = await this.db.query(
      `SELECT ta.*, t.min_budget, t.max_budget, o.delegator_id,
              (SELECT q.id FROM offer.quizzes q WHERE q.task_id = t.id) AS quiz_id
         FROM offer.task_applications ta
         JOIN offer.tasks t ON t.id = ta.task_id
         JOIN offer.offers o ON o.id = t.offer_id
        WHERE ta.id = $1`,
      [applicationId],
    );
    const app = found.rows[0];
    if (!app || app.delegator_id !== user.id || app.status === 'withdrawn') throw notFound();
    return app;
  }

  private async read(db: Pick<DatabaseService, 'query'>, applicationId: string) {
    const result = await db.query(
      `SELECT ${APPLICATION_COLUMNS} FROM offer.task_applications ta
         JOIN identity.users u ON u.id = ta.collaborator_id WHERE ta.id = $1`,
      [applicationId],
    );
    return toApplication(result.rows[0]);
  }

  // 404 si la candidature n'est pas au candidat, 409 si elle n'est plus modifiable.
  private async explainMissing(applicationId: string, owner: { collaboratorId: string }) {
    const found = await this.db.query(
      `SELECT status FROM offer.task_applications WHERE id = $1 AND collaborator_id = $2`,
      [applicationId, owner.collaboratorId],
    );
    if (!found.rows[0]) throw notFound();
    throw conflict('APPLICATION_CLOSED');
  }
}
