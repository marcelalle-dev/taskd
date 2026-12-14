import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
@Injectable()
export class RolesService {
  constructor(private readonly db: DatabaseService) {}
  async activate(userId: string, role: 'delegator' | 'collaborator') {
    const table = role === 'delegator' ? 'delegators' : 'collaborators';
    const result = await this.db.query(`INSERT INTO identity.${table} (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING RETURNING user_id`, [userId]);
    return { role, active: true, alreadyActive: result.rowCount === 0 };
  }
}
