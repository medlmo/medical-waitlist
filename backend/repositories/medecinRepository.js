const { pool, inTransaction } = require('../db');
const refreshTokens = require('./refreshTokenRepository');

const findByEmail = async (email) => {
  const result = await pool.query(
    `SELECT m.id, m.email, m.password_hash, m.nom, m.prenom,
            COALESCE(c.nom_cabinet, legacy.nom_cabinet) AS nom_cabinet, m.cabinet_code,
            m.role, m.created_at, m.session_version
     FROM medecins m
     LEFT JOIN cabinets c USING (cabinet_code)
     LEFT JOIN LATERAL (
       SELECT m2.nom_cabinet
       FROM medecins m2
       WHERE m2.cabinet_code = m.cabinet_code
       ORDER BY (m2.role = 'medecin') DESC, m2.id
       LIMIT 1
     ) legacy ON TRUE
     WHERE m.email = $1`,
    [email]
  );
  return result.rows[0] || null;
};

const findById = async (id, db = pool) => {
  const result = await db.query(
    `SELECT m.id, m.email, m.nom, m.prenom,
            COALESCE(c.nom_cabinet, legacy.nom_cabinet) AS nom_cabinet, m.cabinet_code, m.role,
            m.created_at, m.session_version
     FROM medecins m
     LEFT JOIN cabinets c USING (cabinet_code)
     LEFT JOIN LATERAL (
       SELECT m2.nom_cabinet
       FROM medecins m2
       WHERE m2.cabinet_code = m.cabinet_code
       ORDER BY (m2.role = 'medecin') DESC, m2.id
       LIMIT 1
     ) legacy ON TRUE
     WHERE m.id = $1`,
    [id]
  );
  return result.rows[0] || null;
};

const findByCabinetCode = async (cabinetCode) => {
  const result = await pool.query(
    `SELECT cabinet_code, nom_cabinet
     FROM cabinets WHERE cabinet_code = $1
     UNION ALL
     SELECT fallback.cabinet_code, fallback.nom_cabinet
     FROM (
       SELECT m.cabinet_code, m.nom_cabinet
       FROM medecins m
       WHERE m.cabinet_code = $1
         AND NOT EXISTS (SELECT 1 FROM cabinets c WHERE c.cabinet_code = m.cabinet_code)
       ORDER BY (m.role = 'medecin') DESC, m.id
       LIMIT 1
     ) fallback
     LIMIT 1`,
    [cabinetCode]
  );
  return result.rows[0] || null;
};

const createMedecin = async ({ email, password_hash, nom, prenom, nom_cabinet, cabinet_code, role }) =>
  inTransaction(async (client) => {
    if (role === 'medecin') {
      await client.query(
        'INSERT INTO cabinets (cabinet_code, nom_cabinet) VALUES ($1, $2)',
        [cabinet_code, nom_cabinet]
      );
    }
    const { rows } = await client.query(
      `INSERT INTO medecins (email, password_hash, nom, prenom, cabinet_code, role)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, email, nom, prenom, cabinet_code, role, created_at`,
      [email, password_hash, nom, prenom, cabinet_code, role || 'assistante']
    );
    return { ...rows[0], nom_cabinet };
  });

const getAllMedecins = async () => {
  const result = await pool.query(
    `SELECT m.id, m.email, m.nom, m.prenom,
            COALESCE(c.nom_cabinet, legacy.nom_cabinet) AS nom_cabinet,
            m.cabinet_code, m.role, m.created_at,
            COUNT(p.id) FILTER (WHERE p.statut = 'en_attente' AND DATE(p.heure_arrivee) = CURRENT_DATE) AS en_attente,
            COUNT(p.id) FILTER (WHERE p.statut = 'en_consultation') AS en_consultation,
            COUNT(p.id) FILTER (WHERE DATE(p.heure_arrivee) = CURRENT_DATE) AS patients_today
     FROM medecins m LEFT JOIN cabinets c USING (cabinet_code)
     LEFT JOIN LATERAL (
       SELECT m2.nom_cabinet
       FROM medecins m2
       WHERE m2.cabinet_code = m.cabinet_code
       ORDER BY (m2.role = 'medecin') DESC, m2.id
       LIMIT 1
     ) legacy ON TRUE
     LEFT JOIN patients p ON p.cabinet_code = m.cabinet_code
     GROUP BY m.id, c.nom_cabinet, legacy.nom_cabinet
     ORDER BY m.cabinet_code, m.role, m.created_at DESC`
  );
  return result.rows;
};

const getCabinets = async () => {
  const result = await pool.query(
    `SELECT cabinet_code, nom_cabinet FROM cabinets
     UNION ALL
     SELECT fallback.cabinet_code, fallback.nom_cabinet
     FROM (
       SELECT DISTINCT ON (m.cabinet_code) m.cabinet_code, m.nom_cabinet
       FROM medecins m
       WHERE NOT EXISTS (SELECT 1 FROM cabinets c WHERE c.cabinet_code = m.cabinet_code)
       ORDER BY m.cabinet_code, (m.role = 'medecin') DESC, m.id
     ) fallback
     ORDER BY nom_cabinet`
  );
  return result.rows;
};

const deleteMedecin = async (id) => {
  const result = await pool.query(
    'DELETE FROM medecins WHERE id = $1 RETURNING id, email, nom, prenom',
    [id]
  );
  return result.rows[0] || null;
};

const updatePassword = async (id, password_hash) =>
  inTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE medecins SET password_hash = $1, session_version = session_version + 1
       WHERE id = $2 RETURNING id, email`,
      [password_hash, id]
    );
    if (rows[0]) await refreshTokens.revokeAllForMedecin(id, client);
    return rows[0] || null;
  });

const updateMedecin = async (id, { nom, prenom, email, nom_cabinet }) =>
  inTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE medecins SET
         nom = COALESCE($1, nom),
         prenom = COALESCE($2, prenom),
         email = COALESCE($3, email)
       WHERE id = $4 RETURNING cabinet_code`,
      [nom, prenom, email?.toLowerCase(), id]
    );
    if (!rows[0]) return null;
    if (nom_cabinet) {
      const result = await client.query('UPDATE cabinets SET nom_cabinet = $1 WHERE cabinet_code = $2',
        [nom_cabinet, rows[0].cabinet_code]);
      if (!result.rowCount) {
        await client.query('UPDATE medecins SET nom_cabinet = $1 WHERE cabinet_code = $2',
          [nom_cabinet, rows[0].cabinet_code]);
      }
    }
    const { session_version, ...account } = await findById(id, client);
    return account;
  });

module.exports = {
  findByEmail, findById, findByCabinetCode,
  createMedecin, getAllMedecins, getCabinets, deleteMedecin, updatePassword, updateMedecin,
};
