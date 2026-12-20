import { ApiError } from '../../http/api-error.js';

const publicColumns = 'id::text AS id, name, email, phone, role';

export function createAuthRepository(database) {
  return {
    async register({ name, email, phone, role }, hash) {
      const { rows } = await database.query(
        `INSERT INTO app_user (name, email, phone, role, password_hash)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT DO NOTHING RETURNING ${publicColumns}`,
        [name, email, phone, role, hash],
      );
      if (!rows.length) {
        throw new ApiError(409, 'EMAIL_OR_PHONE_EXISTS', 'Email hoặc số điện thoại đã được sử dụng.');
      }
      return rows[0];
    },

    async byEmail(email) {
      const { rows } = await database.query(
        `SELECT ${publicColumns}, password_hash FROM app_user WHERE email = $1`, [email],
      );
      return rows[0];
    },

    async byId(id) {
      const { rows } = await database.query(`SELECT ${publicColumns} FROM app_user WHERE id = $1`, [id]);
      return rows[0];
    },
  };
}
