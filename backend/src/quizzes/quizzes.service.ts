import { Injectable } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { ApiException, invalid, notFound } from '../common/api-exception';
import { iso } from '../common/mappers';
import { SessionUser } from '../common/session';
import { DatabaseService } from '../database/database.service';
import { TasksService } from '../tasks/tasks.service';
import { runClock, scoreOf } from './quiz-clock';
import { QuizDto } from './quizzes.dto';

const DEFAULT_DURATION = 60;

type Row = Record<string, any>;

@Injectable()
export class QuizzesService {
  constructor(
    private readonly db: DatabaseService,
    private readonly tasks: TasksService,
  ) {}

  // ----- Côté délégueur : écrire le test d'une tâche -----

  async getQuiz(user: SessionUser, taskId: string) {
    await this.tasks.ownedRow(user, taskId);
    const quiz = await this.db.query(
      `SELECT q.id, q.title, EXISTS (SELECT 1 FROM offer.quiz_attempts qa WHERE qa.quiz_id = q.id) AS locked
         FROM offer.quizzes q WHERE q.task_id = $1`,
      [taskId],
    );
    if (!quiz.rows[0]) throw notFound();
    const { id, title, locked } = quiz.rows[0];
    const questions = await this.questions(this.db, id, true);
    return {
      id,
      title,
      locked,
      questions: questions.map((q) => ({
        statement: q.statement,
        duration_seconds: q.duration_seconds,
        options: q.options.map((o: Row) => ({ label: o.label, is_correct: o.is_correct })),
      })),
    };
  }

  async saveQuiz(user: SessionUser, taskId: string, dto: QuizDto) {
    await this.tasks.ownedRow(user, taskId);

    const total = dto.questions.reduce((sum, q) => sum + (q.duration_seconds ?? DEFAULT_DURATION), 0);
    if (total < 60 || total > 3600) throw invalid('questions', 'TOTAL_DURATION_OUT_OF_RANGE');
    for (const [i, question] of dto.questions.entries()) {
      if (question.options.filter((o) => o.is_correct).length !== 1) {
        throw invalid(`questions.${i}.options`, 'ONE_CORRECT_REQUIRED');
      }
      const labels = question.options.map((o) => o.label.trim().toLowerCase());
      if (new Set(labels).size !== labels.length) throw invalid(`questions.${i}.options`, 'DUPLICATE_LABEL');
    }

    await this.db.transaction(async (client) => {
      const existing = await client.query(
        `SELECT q.id, EXISTS (SELECT 1 FROM offer.quiz_attempts qa WHERE qa.quiz_id = q.id) AS locked
           FROM offer.quizzes q WHERE q.task_id = $1 FOR UPDATE`,
        [taskId],
      );
      // Dès qu'un candidat a commencé, modifier le test fausserait les notes.
      if (existing.rows[0]?.locked) throw new ApiException(409, 'QUIZ_LOCKED');

      let quizId: string = existing.rows[0]?.id;
      if (quizId) {
        await client.query(`UPDATE offer.quizzes SET title = $2 WHERE id = $1`, [quizId, dto.title.trim()]);
        await client.query(`DELETE FROM offer.questions WHERE quiz_id = $1`, [quizId]); // options en cascade
      } else {
        const created = await client.query(
          `INSERT INTO offer.quizzes (title, task_id) VALUES ($1, $2) RETURNING id`,
          [dto.title.trim(), taskId],
        );
        quizId = created.rows[0].id;
      }

      for (const [i, question] of dto.questions.entries()) {
        const q = await client.query(
          `INSERT INTO offer.questions (statement, duration_seconds, quiz_id, position) VALUES ($1, $2, $3, $4) RETURNING id`,
          [question.statement.trim(), question.duration_seconds ?? DEFAULT_DURATION, quizId, i + 1],
        );
        for (const option of question.options) {
          // clock_timestamp() : un horodatage distinct par ligne, pour garder l'ordre de saisie.
          await client.query(
            `INSERT INTO offer.options (title, is_correct, question_id, created_at) VALUES ($1, $2, $3, clock_timestamp())`,
            [option.label.trim(), option.is_correct, q.rows[0].id],
          );
        }
      }
    });
    return this.getQuiz(user, taskId);
  }

  // ----- Côté candidat : passer le test -----

  // Crée une tentative (à la candidature, ou pour un nouveau passage demandé par le délégueur).
  async createAttempt(client: PoolClient, quizId: string, collaboratorId: string, taskId: string) {
    const created = await client.query(
      `INSERT INTO offer.quiz_attempts (collaborator_id, quiz_id) VALUES ($1, $2) RETURNING id, started_at`,
      [collaboratorId, quizId],
    );
    const stats = await client.query(
      `SELECT count(*)::int AS n, COALESCE(sum(duration_seconds), 0)::int AS seconds FROM offer.questions WHERE quiz_id = $1`,
      [quizId],
    );
    const startedAt = new Date(created.rows[0].started_at);
    return {
      id: created.rows[0].id as string,
      task_id: taskId,
      questions_count: stats.rows[0].n as number,
      started_at: startedAt.toISOString(),
      expires_at: new Date(startedAt.getTime() + stats.rows[0].seconds * 1000).toISOString(),
    };
  }

  async currentQuestion(user: SessionUser, attemptId: string) {
    const attempt = await this.attemptRow(user, attemptId);
    if (!attempt.opened_at && !attempt.submitted_at) {
      // Première ouverture : le chrono démarre maintenant.
      const opened = await this.db.query(
        `UPDATE offer.quiz_attempts SET opened_at = now() WHERE id = $1 AND opened_at IS NULL RETURNING opened_at`,
        [attemptId],
      );
      attempt.opened_at = opened.rows[0]?.opened_at ?? new Date();
    }
    return this.state(attempt);
  }

  async answer(user: SessionUser, attemptId: string, questionId: string, optionId: string) {
    const attempt = await this.attemptRow(user, attemptId);
    if (!attempt.opened_at) throw new ApiException(409, 'QUIZ_NOT_STARTED');

    const questions = await this.questions(this.db, attempt.quiz_id, true);
    const clock = runClock(questions, await this.answers(attemptId), new Date(attempt.opened_at), new Date());
    if (attempt.submitted_at || clock.done) throw new ApiException(409, 'QUIZ_ALREADY_COMPLETED');

    const current = questions[clock.index];
    // Réponse à une autre question que la question en cours (ex. temps écoulé) : refusée.
    if (current.id !== questionId) throw new ApiException(409, 'QUESTION_NOT_CURRENT');
    if (!current.options.some((o: Row) => o.id === optionId)) throw invalid('option_id', 'NOT_IN_QUESTION');

    await this.db.query(
      `INSERT INTO offer.attempt_answers (quiz_attempt_id, option_id) VALUES ($1, $2)`,
      [attemptId, optionId],
    );
    return this.state(attempt);
  }

  async listMine(user: SessionUser) {
    const attempts = await this.db.query(
      `SELECT qa.*, t.name AS task_name, t.deadline AS task_deadline, o.name AS offer_name
         FROM offer.quiz_attempts qa
         JOIN offer.quizzes q ON q.id = qa.quiz_id
         JOIN offer.tasks t ON t.id = q.task_id
         JOIN offer.offers o ON o.id = t.offer_id
        WHERE qa.collaborator_id = $1
        ORDER BY qa.started_at DESC`,
      [user.id],
    );
    const items: Row[] = [];
    for (const attempt of attempts.rows) {
      // Une tentative ouverte dont le temps est écoulé est terminée : on la clôt au passage.
      const state = attempt.opened_at && !attempt.submitted_at ? await this.state(attempt) : null;
      const completed = Boolean(attempt.submitted_at) || Boolean(state?.completed);
      const expired = !completed && new Date(attempt.task_deadline) <= new Date();
      items.push({
        id: attempt.id,
        task_name: attempt.task_name,
        offer_name: attempt.offer_name,
        status: completed ? 'completed' : expired ? 'expired' : 'to_take',
        score: completed ? Number(state?.result?.score ?? attempt.score) : null,
        date: iso(attempt.submitted_at ?? attempt.started_at),
      });
    }
    return items;
  }

  // ----- Utilitaires -----

  // État affiché au candidat ; clôt la tentative (note + candidature) quand elle se termine.
  private async state(attempt: Row) {
    const questions = await this.questions(this.db, attempt.quiz_id, true);
    const answeredAt = await this.answers(attempt.id);
    const openedAt = new Date(attempt.opened_at ?? attempt.started_at);
    const clock = attempt.submitted_at ? ({ done: true } as const) : runClock(questions, answeredAt, openedAt, new Date());

    if (!clock.done) {
      const q = questions[clock.index];
      return {
        completed: false,
        current_index: clock.index + 1,
        questions_count: questions.length,
        expires_at: clock.expiresAt.toISOString(),
        question: {
          id: q.id,
          position: clock.index + 1,
          statement: q.statement,
          options: q.options.map((o: Row) => ({ id: o.id, label: o.label })), // jamais is_correct
        },
        result: null,
      };
    }

    let score = attempt.score === null || attempt.score === undefined ? null : Number(attempt.score);
    if (!attempt.submitted_at) {
      // Bonne réponse = l'option choisie pour la question est celle marquée is_correct.
      const chosen = answeredAt.chosen ?? new Set<string>();
      const correct = questions.filter((q) => q.options.some((o: Row) => o.is_correct && chosen.has(o.id))).length;
      score = scoreOf(correct, questions.length);
      await this.db.transaction(async (client) => {
        const closed = await client.query(
          `UPDATE offer.quiz_attempts SET submitted_at = now(), score = $2
            WHERE id = $1 AND submitted_at IS NULL RETURNING id`,
          [attempt.id, score],
        );
        if (closed.rows.length) {
          // Test terminé : la candidature passe de "pending_quiz" à "submitted".
          await client.query(
            `UPDATE offer.task_applications ta SET status = 'submitted'
               FROM offer.quizzes q
              WHERE q.id = $1 AND ta.task_id = q.task_id AND ta.collaborator_id = $2 AND ta.status = 'pending_quiz'`,
            [attempt.quiz_id, attempt.collaborator_id],
          );
        }
      });
      attempt.submitted_at = new Date();
      attempt.score = score;
    }
    return {
      completed: true,
      current_index: questions.length,
      questions_count: questions.length,
      expires_at: iso(attempt.submitted_at),
      question: null,
      result: { score: score ?? 0 },
    };
  }

  private async attemptRow(user: SessionUser, attemptId: string) {
    const result = await this.db.query(
      `SELECT * FROM offer.quiz_attempts WHERE id = $1 AND collaborator_id = $2`,
      [attemptId, user.id],
    );
    if (!result.rows[0]) throw notFound();
    return result.rows[0];
  }

  // Questions dans l'ordre, avec leurs options (et la réponse choisie si attemptId est connu).
  private async questions(db: Pick<DatabaseService, 'query'>, quizId: string, withOptions: boolean) {
    const result = await db.query(
      `SELECT qq.id, qq.statement, qq.duration_seconds,
              ${withOptions ? `COALESCE((SELECT json_agg(json_build_object('id', op.id, 'label', op.title, 'is_correct', op.is_correct)
                                                  ORDER BY op.created_at, op.id)
                                          FROM offer.options op WHERE op.question_id = qq.id), '[]')` : `'[]'::json`} AS options
         FROM offer.questions qq
        WHERE qq.quiz_id = $1
        ORDER BY qq.position, qq.created_at, qq.id`,
      [quizId],
    );
    return result.rows;
  }

  // question_id -> date de la réponse ; marque aussi l'option choisie.
  private async answers(attemptId: string): Promise<Map<string, Date> & { chosen?: Set<string> }> {
    const result = await this.db.query(
      `SELECT op.question_id, aa.option_id, aa.created_at
         FROM offer.attempt_answers aa JOIN offer.options op ON op.id = aa.option_id
        WHERE aa.quiz_attempt_id = $1`,
      [attemptId],
    );
    const map = new Map<string, Date>() as Map<string, Date> & { chosen?: Set<string> };
    map.chosen = new Set(result.rows.map((r) => r.option_id as string));
    for (const row of result.rows) map.set(row.question_id, new Date(row.created_at));
    return map;
  }
}
