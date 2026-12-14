import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
@Injectable()
export class ProfileService {
  constructor(private readonly db: DatabaseService) {}
  async get(userId: string) {
    const r = await this.db.query(`SELECT u.id,u.last_name AS nom,u.first_name AS prenom,u.username AS pseudo,u.phone_number AS telephone,u.email,u.profession,u.created_at,u.updated_at,EXISTS(SELECT 1 FROM identity.delegators d WHERE d.user_id=u.id) AS is_delegator,EXISTS(SELECT 1 FROM identity.collaborators c WHERE c.user_id=u.id) AS is_collaborator FROM identity.users u WHERE u.id=$1`, [userId]);
    if (!r.rows[0]) throw new NotFoundException('Utilisateur introuvable.');
    return r.rows[0];
  }
  async update(userId: string, dto: UpdateProfileDto) {
    const map: Record<string,string> = { nom:'last_name', prenom:'first_name', pseudo:'username', telephone:'phone_number', email:'email', profession:'profession' };
    const entries = Object.entries(dto).filter(([k,v]) => map[k] && v !== undefined);
    if (!entries.length) throw new BadRequestException('Aucune information à modifier.');
    const values = entries.map(([k,v]) => k === 'email' ? String(v).trim().toLowerCase() : v);
    const sets = entries.map(([k],i) => `${map[k]}=$${i+1}`);
    try {
      const r = await this.db.query(`UPDATE identity.users SET ${sets.join(',')} WHERE id=$${values.length+1} RETURNING id,last_name AS nom,first_name AS prenom,username AS pseudo,phone_number AS telephone,email,profession,updated_at`, [...values,userId]);
      if (!r.rows[0]) throw new NotFoundException('Utilisateur introuvable.');
      return r.rows[0];
    } catch (e: any) { if (e.code === '23505') throw new ConflictException('Email ou pseudo déjà utilisé.'); throw e; }
  }
}
