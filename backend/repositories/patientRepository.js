const { pool, inTransaction } = require('../db');
const { AppError } = require('../errors');
const { decrypt, encryptPatientFields, decryptPatientRow } = require('../security/encryption');
const { normalizePhone } = require('../phone');

// Le verrou consultatif fonctionne aussi pour les anciens cabinets sans ligne dédiée.
async function lockCabinet(client, cabinetCode) {
  await client.query(
    'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
    [cabinetCode]
  );
  const { rows } = await client.query(
    'SELECT id FROM medecins WHERE cabinet_code = $1 ORDER BY id LIMIT 1 FOR SHARE',
    [cabinetCode]
  );
  if (!rows.length) throw new AppError('Cabinet introuvable', 404);
}

const createPatient = async ({ nom, prenom, age, telephone, motif, medecinId, cabinetCode }) => {
  const encrypted = encryptPatientFields({ nom, prenom, telephone });
  return inTransaction(async (client) => {
    await lockCabinet(client, cabinetCode);

    let code;
    while (true) {
      code = Math.floor(1000 + Math.random() * 9000).toString();
      const check = await client.query(
        `SELECT p.id FROM patients p
         WHERE p.code = $1 AND p.cabinet_code = $2 AND DATE(p.heure_arrivee) = CURRENT_DATE`,
        [code, cabinetCode]
      );
      if (check.rows.length === 0) break;
    }

    const result = await client.query(
      `INSERT INTO patients (medecin_id, cabinet_code, nom, prenom, age, telephone, motif, code, statut)
       SELECT id, cabinet_code, $3, $4, $5, $6, $7, $8, 'en_attente'
       FROM medecins WHERE id = $1 AND cabinet_code = $2
       RETURNING *`,
      [medecinId, cabinetCode, encrypted.nom, encrypted.prenom, age, encrypted.telephone, motif, code]
    );
    if (!result.rows.length) throw new AppError('Compte indisponible', 401);
    return decryptPatientRow(result.rows[0]);
  });
};

const getPatientsForToday = async (cabinetCode) => {
  const result = await pool.query(
    `SELECT p.* FROM patients p
     WHERE p.cabinet_code = $1
     AND (p.statut = 'en_consultation'
          OR (p.statut = 'en_attente' AND DATE(p.heure_arrivee) = CURRENT_DATE))
     ORDER BY p.heure_arrivee, p.id`,
    [cabinetCode]
  );
  return result.rows.map(decryptPatientRow);
};

const getHistoryForToday = async (cabinetCode) => {
  const result = await pool.query(
    `SELECT p.* FROM patients p
     WHERE p.cabinet_code = $1
     AND p.statut IN ('termine', 'annule')
     AND DATE(p.heure_arrivee) = CURRENT_DATE
     ORDER BY p.heure_fin DESC
     LIMIT 20`,
    [cabinetCode]
  );
  return result.rows.map(decryptPatientRow);
};

const allowedTransitions = {
  en_attente: ['en_consultation', 'annule'],
  en_consultation: ['termine', 'annule', 'en_attente'],
  termine: ['en_attente'],
  annule: ['en_attente'],
};

async function transitionPatient(cabinetCode, statut, patientId = null) {
  return inTransaction(async (client) => {
    await lockCabinet(client, cabinetCode);

    // L'appel automatique choisit le premier dossier après acquisition du verrou.
    const { rows: [patient] } = patientId === null
      ? await client.query(
          `SELECT * FROM patients
           WHERE cabinet_code = $1 AND statut = 'en_attente' AND DATE(heure_arrivee) = CURRENT_DATE
           ORDER BY heure_arrivee, id LIMIT 1 FOR UPDATE`,
          [cabinetCode]
        )
      : await client.query(
          'SELECT * FROM patients WHERE cabinet_code = $1 AND id = $2 FOR UPDATE',
          [cabinetCode, patientId]
        );

    if (!patient) {
      throw new AppError(patientId === null ? 'Aucun patient en attente' : 'Patient non trouvé', 404);
    }
    if (patient.statut === statut) return decryptPatientRow(patient);
    if (!allowedTransitions[patient.statut]?.includes(statut)) {
      throw new AppError('Ce changement de statut est incompatible avec l’état actuel du dossier.', 409);
    }

    try {
      const { rows } = await client.query(
        `UPDATE patients SET statut = $1::text,
           heure_appel = CASE
             WHEN $1 = 'en_attente' THEN NULL
             WHEN $1 = 'en_consultation' THEN statement_timestamp()
             ELSE heure_appel END,
           heure_fin = CASE WHEN $1 IN ('termine', 'annule') THEN statement_timestamp() END
         WHERE id = $2 AND cabinet_code = $3
         RETURNING *`,
        [statut, patient.id, cabinetCode]
      );
      return decryptPatientRow(rows[0]);
    } catch (error) {
      if (error.code === '23505' && error.constraint === 'idx_patients_consultation_active') {
        throw new AppError('Un patient est déjà en consultation', 409);
      }
      throw error;
    }
  });
}

const findPatientForVerification = async ({ code, normalizedPhone, cabinetCode }) => {
  const result = await pool.query(
    `SELECT p.telephone, p.statut, p.heure_arrivee FROM patients p
     WHERE p.code = $1
     AND p.cabinet_code = $2
     AND DATE(p.heure_arrivee) = CURRENT_DATE`,
    [code, cabinetCode]
  );

  for (const row of result.rows) {
    if (normalizedPhone && normalizePhone(decrypt(row.telephone)) === normalizedPhone) {
      return { statut: row.statut, heure_arrivee: row.heure_arrivee };
    }
  }
  return null;
};

const countWaitingBefore = async (heureArrivee, cabinetCode) => {
  const result = await pool.query(
    `SELECT COUNT(*) as position FROM patients p
     WHERE p.cabinet_code = $1
     AND p.statut = 'en_attente'
     AND p.heure_arrivee < $2
     AND DATE(p.heure_arrivee) = CURRENT_DATE`,
    [cabinetCode, heureArrivee]
  );
  return parseInt(result.rows[0].position, 10);
};

const getStatsForToday = async (cabinetCode) => {
  const result = await pool.query(
    `SELECT
      COUNT(*) FILTER (WHERE p.statut = 'en_attente') as en_attente,
      COUNT(*) FILTER (WHERE p.statut = 'en_consultation') as en_consultation,
      COUNT(*) FILTER (WHERE p.statut IN ('termine', 'annule')) as traites,
      COUNT(*) FILTER (WHERE p.statut = 'termine') as termines
     FROM patients p
     WHERE p.cabinet_code = $1
     AND (DATE(p.heure_arrivee) = CURRENT_DATE OR p.statut = 'en_consultation')`,
    [cabinetCode]
  );
  return result.rows[0];
};

const getAverageConsultationDuration = async (cabinetCode) => {
  const result = await pool.query(
    `SELECT COALESCE(
      ROUND(AVG(EXTRACT(EPOCH FROM (p.heure_fin - p.heure_appel)) / 60) FILTER (
        WHERE p.statut = 'termine' AND p.heure_appel IS NOT NULL AND p.heure_fin IS NOT NULL
      ), 0),
      15
    ) as duree_moyenne
     FROM patients p
     WHERE p.cabinet_code = $1
     AND DATE(p.heure_arrivee) = CURRENT_DATE`,
    [cabinetCode]
  );
  return parseInt(result.rows[0].duree_moyenne, 10);
};

const getDailyBilan = async (cabinetCode) => {
  const result = await pool.query(
    `SELECT
      COUNT(*) as total_patients,
      COUNT(*) FILTER (WHERE p.statut = 'termine') as termines,
      COUNT(*) FILTER (WHERE p.statut = 'annule') as annules,
      COUNT(*) FILTER (WHERE p.motif = 'premier_contact') as premier_contact,
      COUNT(*) FILTER (WHERE p.motif = 'controle') as controle,
      ROUND(
        AVG(EXTRACT(EPOCH FROM (p.heure_fin - p.heure_appel)) / 60)
        FILTER (WHERE p.statut = 'termine' AND p.heure_appel IS NOT NULL AND p.heure_fin IS NOT NULL)
      , 1) as duree_moyenne_minutes
     FROM patients p
     WHERE p.cabinet_code = $1
     AND DATE(p.heure_arrivee) = CURRENT_DATE`,
    [cabinetCode]
  );
  return result.rows[0];
};

async function deleteOldPatients() {
  const result = await pool.query(
    `DELETE FROM patients WHERE DATE(heure_arrivee) < CURRENT_DATE - INTERVAL '1 day'`
  );
  return result.rowCount;
}

module.exports = {
  createPatient,
  getPatientsForToday,
  getHistoryForToday,
  transitionPatient,
  findPatientForVerification,
  countWaitingBefore,
  getStatsForToday,
  getAverageConsultationDuration,
  getDailyBilan,
  deleteOldPatients,
};
