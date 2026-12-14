import type { DatabaseService } from '../database/database.service';
import type { Role } from '../common/session';

// Forme "User" du contrat, renvoyée par /auth/login, /auth/register et /me.
export type ApiUser = {
  id: string;
  last_name: string;
  first_name: string;
  username?: string;
  email: string;
  phone_number?: string;
  profession?: string;
  roles: Role[];
  profile_completed?: boolean;
  avatar_url: string | null;
  unread_notifications: number;
  unread_messages: number;
};

export async function loadUser(db: Pick<DatabaseService, 'query'>, userId: string): Promise<ApiUser | null> {
  const result = await db.query(
    `SELECT u.id, u.last_name, u.first_name, u.username, u.email, u.phone_number, u.profession,
            EXISTS (SELECT 1 FROM identity.delegators d WHERE d.user_id = u.id) AS is_delegator,
            EXISTS (SELECT 1 FROM identity.collaborators c WHERE c.user_id = u.id) AS is_collaborator,
            EXISTS (SELECT 1 FROM identity.cvs cv WHERE cv.collaborator_id = u.id) AS has_cv
       FROM identity.users u
      WHERE u.id = $1`,
    [userId],
  );
  const row = result.rows[0];
  if (!row) return null;

  const roles: Role[] = [];
  if (row.is_delegator) roles.push('delegator');
  if (row.is_collaborator) roles.push('collaborator');

  return {
    id: row.id,
    last_name: row.last_name,
    first_name: row.first_name,
    ...(row.username ? { username: row.username } : {}),
    email: row.email,
    phone_number: row.phone_number,
    profession: row.profession,
    roles,
    // Le contrat ne le donne que pour un collaborateur : CV rempli = profil complet.
    ...(row.is_collaborator ? { profile_completed: row.has_cv } : {}),
    avatar_url: null,
    unread_notifications: 0,
    unread_messages: 0,
  };
}
