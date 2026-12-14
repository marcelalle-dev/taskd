import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import { mkdir, rm, writeFile } from 'fs/promises';
import { extname, join, resolve } from 'path';
import { ApiException, invalid, notFound } from '../common/api-exception';
import { FILE_TYPES, levelToDb, pageParams, toPage } from '../common/mappers';
import { requireRole, SessionUser } from '../common/session';
import { DatabaseService } from '../database/database.service';
import { TaskStep1Dto, TaskUpdateDto } from './tasks.dto';
import { TASK_COLUMNS, toOpenTaskDetail, toOpenTaskSummary, toTask } from './task-views';

export const MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 Mo par fichier
const MAX_FILES_PER_TASK = 10;
const DOWNLOAD_LINK_MINUTES = 15;

export type UploadedFileLike = { originalname: string; size: number; buffer: Buffer };

export function uploadDir() {
  return resolve(process.env.UPLOAD_DIR ?? 'uploads');
}

// Tâche "ouverte" aux candidatures : publiée, date limite à venir, offre active.
const OPEN_TASK = `t.status IN ('published','selecting') AND t.deadline > now() AND o.deleted_at IS NULL`;

@Injectable()
export class TasksService {
  constructor(
    private readonly db: DatabaseService,
    private readonly jwt: JwtService,
  ) {}

  // ----- Côté délégueur -----

  async create(user: SessionUser, offerId: string, dto: TaskStep1Dto) {
    requireRole(user, 'delegator');
    const offer = await this.db.query(
      `SELECT min_budget, max_budget FROM offer.offers WHERE id = $1 AND delegator_id = $2 AND deleted_at IS NULL`,
      [offerId, user.id],
    );
    if (!offer.rows[0]) throw notFound();
    checkDeadline(dto.deadline);
    await this.ensureUniqueName(offerId, dto.name);

    // Budget et niveau sont obligatoires en base : on part du budget de l'offre,
    // l'assistant les précise à l'étape suivante (PATCH).
    const created = await this.db.query(
      `INSERT INTO offer.tasks (name, description, deadline, min_budget, max_budget, required_level, offer_id)
       VALUES ($1, $2, $3, $4, $5, 'beginner', $6) RETURNING id`,
      [dto.name.trim(), dto.description.trim(), dto.deadline, offer.rows[0].min_budget, offer.rows[0].max_budget, offerId],
    );
    return this.get(user, created.rows[0].id);
  }

  async get(user: SessionUser, taskId: string) {
    return toTask(await this.ownedRow(user, taskId));
  }

  async update(user: SessionUser, taskId: string, dto: TaskUpdateDto) {
    const row = await this.ownedRow(user, taskId);
    if (dto.deadline !== undefined) checkDeadline(dto.deadline);
    if (dto.name !== undefined && dto.name.trim() !== row.name) await this.ensureUniqueName(row.offer_id, dto.name);
    if (dto.budget && dto.budget.max <= dto.budget.min) throw invalid('budget.max', 'MUST_EXCEED_MIN');
    if (dto.places_count !== undefined && dto.places_count < row.accepted_count) {
      throw invalid('places_count', 'BELOW_ACCEPTED');
    }
    if (dto.status === 'completed' && row.status === 'draft') throw new ApiException(409, 'TASK_NOT_PUBLISHED');

    await this.db.transaction(async (client) => {
      await client.query(
        `UPDATE offer.tasks SET
           name           = COALESCE($2, name),
           description    = COALESCE($3, description),
           deadline       = COALESCE($4, deadline),
           required_level = COALESCE($5, required_level),
           min_budget     = COALESCE($6, min_budget),
           max_budget     = COALESCE($7, max_budget),
           places_count   = COALESCE($8, places_count),
           status         = COALESCE($9, status)
         WHERE id = $1`,
        [
          taskId,
          dto.name?.trim() ?? null,
          dto.description?.trim() ?? null,
          dto.deadline ?? null,
          dto.required_level ? levelToDb(dto.required_level) : null,
          dto.budget?.min ?? null,
          dto.budget?.max ?? null,
          dto.places_count ?? null,
          dto.status === 'completed' ? 'validated' : null,
        ],
      );
      if (dto.skill_ids) {
        await client.query(`DELETE FROM offer.task_skills WHERE task_id = $1`, [taskId]);
        for (const skillId of new Set(dto.skill_ids)) {
          await client.query(`INSERT INTO offer.task_skills (task_id, skill_id) VALUES ($1, $2)`, [taskId, skillId]);
        }
      }
    });
    return this.get(user, taskId);
  }

  // Publie une tâche brouillon (et l'offre qui la contient).
  async publish(user: SessionUser, taskId: string) {
    const row = await this.ownedRow(user, taskId);
    if (row.status === 'draft') {
      if (!row.skills.length) throw invalid('skill_ids', 'REQUIRED');
      if (new Date(row.deadline) <= new Date()) throw invalid('deadline', 'IN_THE_PAST');
      await this.db.transaction(async (client) => {
        await client.query(`UPDATE offer.tasks SET status = 'published' WHERE id = $1`, [taskId]);
        await client.query(
          `UPDATE offer.offers SET published_at = COALESCE(published_at, now()) WHERE id = $1`,
          [row.offer_id],
        );
      });
    }
    return this.get(user, taskId);
  }

  // ----- Pièces jointes -----

  async addAttachment(user: SessionUser, taskId: string, file: UploadedFileLike | undefined) {
    const row = await this.ownedRow(user, taskId);
    if (!file) throw invalid('file', 'REQUIRED');
    if (file.size > MAX_FILE_BYTES) throw new ApiException(413, 'FILE_TOO_LARGE');
    let ext = extname(file.originalname).slice(1).toLowerCase();
    if (ext === 'jpeg') ext = 'jpg';
    if (!FILE_TYPES[ext]) throw new ApiException(415, 'FILE_TYPE_NOT_ALLOWED');
    if (row.attachments.length >= MAX_FILES_PER_TASK) throw new ApiException(409, 'TOO_MANY_FILES');

    // Nom de fichier sur disque généré : jamais le nom fourni par le navigateur.
    const storedName = `${randomUUID()}.${ext}`;
    await mkdir(uploadDir(), { recursive: true });
    await writeFile(join(uploadDir(), storedName), file.buffer);

    const created = await this.db.query(
      `INSERT INTO offer.files (name, type, size, path, task_id) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [file.originalname.slice(0, 255), ext, file.size, storedName, taskId],
    );
    return { id: created.rows[0].id, name: file.originalname, type: FILE_TYPES[ext], size: file.size };
  }

  async deleteAttachment(user: SessionUser, taskId: string, attachmentId: string) {
    await this.ownedRow(user, taskId);
    const deleted = await this.db.query(
      `DELETE FROM offer.files WHERE id = $1 AND task_id = $2 RETURNING path`,
      [attachmentId, taskId],
    );
    if (!deleted.rows[0]) throw notFound();
    await rm(join(uploadDir(), deleted.rows[0].path), { force: true });
  }

  // Lien signé de 15 min : il fonctionne dans un nouvel onglet, même sans cookie.
  async downloadUrl(user: SessionUser, attachmentId: string) {
    const found = await this.db.query(
      `SELECT f.id, t.status, o.delegator_id
         FROM offer.files f JOIN offer.tasks t ON t.id = f.task_id JOIN offer.offers o ON o.id = t.offer_id
        WHERE f.id = $1`,
      [attachmentId],
    );
    const row = found.rows[0];
    // Visible par le propriétaire, ou par tous une fois la tâche publiée.
    if (!row || (row.delegator_id !== user.id && row.status === 'draft')) throw notFound();

    const token = await this.jwt.signAsync({ att: attachmentId }, { expiresIn: `${DOWNLOAD_LINK_MINUTES}m` });
    const base = (process.env.PUBLIC_API_BASE_URL ?? '/api/v1').replace(/\/$/, '');
    return {
      url: `${base}/attachments/${attachmentId}/content?token=${encodeURIComponent(token)}`,
      expires_at: new Date(Date.now() + DOWNLOAD_LINK_MINUTES * 60_000).toISOString(),
    };
  }

  async fileForToken(attachmentId: string, token: string) {
    try {
      const payload = await this.jwt.verifyAsync<{ att?: string }>(token);
      if (payload.att !== attachmentId) throw new Error('mauvais fichier');
    } catch {
      throw notFound();
    }
    const found = await this.db.query(`SELECT name, type, path FROM offer.files WHERE id = $1`, [attachmentId]);
    if (!found.rows[0]) throw notFound();
    const { name, type, path } = found.rows[0];
    return { name: name as string, mime: FILE_TYPES[type] ?? 'application/octet-stream', absolutePath: join(uploadDir(), path) };
  }

  // ----- Côté collaborateur : tâches ouvertes -----

  async listOpen(user: SessionUser, query: { q?: string; skill_ids?: string; page?: string; page_size?: string }) {
    const { page, pageSize, offset } = pageParams(query.page, query.page_size);
    const skillIds = (query.skill_ids ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    const result = await this.db.query(
      `SELECT ${TASK_COLUMNS},
              u.first_name || ' ' || u.last_name AS delegator_name,
              EXISTS (SELECT 1 FROM offer.task_applications ta
                       WHERE ta.task_id = t.id AND ta.collaborator_id = $1 AND ta.status <> 'withdrawn') AS already_applied,
              count(*) OVER () AS total
         FROM offer.tasks t
         JOIN offer.offers o ON o.id = t.offer_id
         JOIN identity.users u ON u.id = o.delegator_id
        WHERE ${OPEN_TASK}
          AND ($2::text IS NULL OR t.name ILIKE '%' || $2 || '%' OR t.description ILIKE '%' || $2 || '%')
          AND (cardinality($3::uuid[]) = 0 OR EXISTS (
                SELECT 1 FROM offer.task_skills ts WHERE ts.task_id = t.id AND ts.skill_id = ANY($3::uuid[])))
        ORDER BY t.deadline ASC
        LIMIT $4 OFFSET $5`,
      [user.id, query.q?.trim() || null, skillIds, pageSize, offset],
    );
    const total = result.rows.length ? Number(result.rows[0].total) : 0;
    return toPage(result.rows.map(toOpenTaskSummary), total, page, pageSize);
  }

  async getOpen(user: SessionUser, taskId: string) {
    const result = await this.db.query(
      `SELECT ${TASK_COLUMNS},
              u.first_name || ' ' || u.last_name AS delegator_name,
              EXISTS (SELECT 1 FROM offer.task_applications ta
                       WHERE ta.task_id = t.id AND ta.collaborator_id = $2 AND ta.status <> 'withdrawn') AS already_applied
         FROM offer.tasks t
         JOIN offer.offers o ON o.id = t.offer_id
         JOIN identity.users u ON u.id = o.delegator_id
        WHERE t.id = $1 AND ${OPEN_TASK}`,
      [taskId, user.id],
    );
    if (!result.rows[0]) throw notFound();
    return toOpenTaskDetail(result.rows[0]);
  }

  // ----- Utilitaires -----

  // La tâche existe ET appartient au délégueur connecté ; sinon 404 (on ne révèle rien).
  async ownedRow(user: SessionUser, taskId: string) {
    const result = await this.db.query(
      `SELECT ${TASK_COLUMNS} FROM offer.tasks t JOIN offer.offers o ON o.id = t.offer_id
        WHERE t.id = $1 AND o.deleted_at IS NULL`,
      [taskId],
    );
    const row = result.rows[0];
    if (!row || row.delegator_id !== user.id) throw notFound();
    return row;
  }

  private async ensureUniqueName(offerId: string, name: string) {
    const exists = await this.db.query(
      `SELECT 1 FROM offer.tasks WHERE offer_id = $1 AND name = $2`,
      [offerId, name.trim()],
    );
    if (exists.rows.length) throw new ApiException(409, 'TASK_NAME_ALREADY_USED', [{ field: 'name', code: 'ALREADY_USED' }]);
  }
}

// La date limite est au plus tôt demain (UTC).
function checkDeadline(deadline: string) {
  const tomorrow = new Date();
  tomorrow.setUTCHours(0, 0, 0, 0);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  if (new Date(deadline) < tomorrow) throw invalid('deadline', 'TOO_SOON');
}

