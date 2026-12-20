const crypto = require('crypto');
const { pool } = require('../db');

const hash = (token) => crypto.createHash('sha256').update(token).digest('hex');

const create = async (medecinId, sessionVersion, token, expiresAt) => {
  const { rowCount } = await pool.query(
    `INSERT INTO refresh_tokens (token_hash, medecin_id, expires_at)
     SELECT $1, id, $3 FROM medecins
     WHERE id = $2 AND session_version = $4
     FOR SHARE`,
    [hash(token), medecinId, expiresAt, sessionVersion]
  );
  return rowCount === 1;
};

const findByToken = async (token) => {
  const { rows } = await pool.query(
    `SELECT m.id, m.email, m.cabinet_code, m.role, m.session_version
     FROM refresh_tokens t JOIN medecins m ON m.id = t.medecin_id
     WHERE t.token_hash = $1 AND t.revoked_at IS NULL AND t.expires_at > NOW()`,
    [hash(token)]
  );
  return rows[0] || null;
};

const revokeByToken = async (token) => {
  await pool.query(
    'UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1',
    [hash(token)]
  );
};

const revokeAllForMedecin = async (medecinId, db = pool) => {
  await db.query(
    'UPDATE refresh_tokens SET revoked_at = NOW() WHERE medecin_id = $1 AND revoked_at IS NULL',
    [medecinId]
  );
};

const cleanupExpired = async () => {
  const { rowCount } = await pool.query(
    `DELETE FROM refresh_tokens
     WHERE expires_at < NOW() OR revoked_at IS NOT NULL`
  );
  return rowCount;
};

module.exports = { create, findByToken, revokeByToken, revokeAllForMedecin, cleanupExpired };
