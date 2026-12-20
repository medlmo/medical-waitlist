const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL && process.env.DATABASE_URL.includes('sslmode=require')
    ? { rejectUnauthorized: false }
    : false,
});

async function inTransaction(operation) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await operation(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function initDB() {
  await inTransaction(async (client) => {
    // Une seule instance applique le schéma lors des démarrages simultanés.
    await client.query("SELECT pg_advisory_xact_lock(hashtext('medical-waitlist-schema'))");
    await client.query(`
      CREATE TABLE IF NOT EXISTS cabinets (
        cabinet_code VARCHAR(10) PRIMARY KEY,
        nom_cabinet VARCHAR(200) NOT NULL
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS medecins (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        nom VARCHAR(100) NOT NULL,
        prenom VARCHAR(100) NOT NULL,
        cabinet_code VARCHAR(10) NOT NULL REFERENCES cabinets(cabinet_code),
        role VARCHAR(20) DEFAULT 'assistante' NOT NULL,
        session_version INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      ALTER TABLE medecins ADD COLUMN IF NOT EXISTS session_version INTEGER NOT NULL DEFAULT 0
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS patients (
        id SERIAL PRIMARY KEY,
        cabinet_code VARCHAR(10) NOT NULL REFERENCES cabinets(cabinet_code),
        medecin_id INTEGER REFERENCES medecins(id) ON DELETE SET NULL,
        nom TEXT NOT NULL,
        prenom TEXT NOT NULL,
        age INTEGER,
        telephone TEXT NOT NULL,
        motif VARCHAR(50) NOT NULL,
        code VARCHAR(10) NOT NULL,
        statut VARCHAR(20) DEFAULT 'en_attente',
        heure_arrivee TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        heure_appel TIMESTAMP,
        heure_fin TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      DO $$
      BEGIN
        ALTER TABLE medecins ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'assistante' NOT NULL;
        ALTER TABLE medecins DROP CONSTRAINT IF EXISTS medecins_cabinet_code_key;

        -- Le nom saisi sur le compte médecin prime sur les anciennes copies des assistantes.
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'medecins'::regclass
                       AND conname = 'medecins_cabinet_code_fkey') THEN
          INSERT INTO cabinets (cabinet_code, nom_cabinet)
          SELECT DISTINCT ON (cabinet_code) cabinet_code, nom_cabinet
          FROM medecins ORDER BY cabinet_code, (role = 'medecin') DESC, id
          ON CONFLICT (cabinet_code) DO NOTHING;
          ALTER TABLE medecins ALTER COLUMN nom_cabinet DROP NOT NULL;
          ALTER TABLE medecins ADD CONSTRAINT medecins_cabinet_code_fkey
            FOREIGN KEY (cabinet_code) REFERENCES cabinets(cabinet_code);
        END IF;

        ALTER TABLE patients ADD COLUMN IF NOT EXISTS medecin_id INTEGER;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'patients'::regclass
                       AND conname = 'patients_cabinet_code_fkey') THEN
          ALTER TABLE patients ADD COLUMN IF NOT EXISTS cabinet_code VARCHAR(10);
          ALTER TABLE patients ALTER COLUMN nom TYPE TEXT,
                               ALTER COLUMN prenom TYPE TEXT,
                               ALTER COLUMN telephone TYPE TEXT;
          UPDATE patients p SET cabinet_code = m.cabinet_code
            FROM medecins m WHERE p.medecin_id = m.id AND p.cabinet_code IS NULL;
          ALTER TABLE patients ADD CONSTRAINT patients_cabinet_code_fkey
            FOREIGN KEY (cabinet_code) REFERENCES cabinets(cabinet_code);

          -- Les anciens dossiers orphelins restent isolés jusqu'à la purge.
          IF EXISTS (SELECT 1 FROM patients WHERE cabinet_code IS NULL) THEN
            ALTER TABLE patients ADD CONSTRAINT patients_cabinet_required
              CHECK (cabinet_code IS NOT NULL) NOT VALID;
          ELSE
            ALTER TABLE patients ALTER COLUMN cabinet_code SET NOT NULL;
          END IF;

          ALTER TABLE patients DROP CONSTRAINT IF EXISTS patients_medecin_id_fkey;
          ALTER TABLE patients ALTER COLUMN medecin_id DROP NOT NULL;
          ALTER TABLE patients ADD CONSTRAINT patients_medecin_id_fkey
            FOREIGN KEY (medecin_id) REFERENCES medecins(id) ON DELETE SET NULL;

          -- En cas de doublon, garder l'appel le plus récent et remettre les autres en file.
          WITH appels AS (
            SELECT id, row_number() OVER (
              PARTITION BY cabinet_code ORDER BY heure_appel DESC NULLS LAST, id DESC
            ) AS rang
            FROM patients WHERE statut = 'en_consultation' AND cabinet_code IS NOT NULL
          )
          UPDATE patients SET statut = 'en_attente'
          FROM appels WHERE patients.id = appels.id AND appels.rang > 1;
          UPDATE patients SET heure_appel = NULL, heure_fin = NULL
            WHERE statut = 'en_attente' AND cabinet_code IS NOT NULL;
          UPDATE patients SET heure_fin = NULL
            WHERE statut = 'en_consultation' AND cabinet_code IS NOT NULL;
        END IF;
      END$$
    `);

    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_consultation_active
      ON patients(cabinet_code) WHERE statut = 'en_consultation'
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_medecins_cabinet_code ON medecins(cabinet_code)
    `);
    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_medecins_cabinet_code_medecin
      ON medecins(cabinet_code) WHERE role = 'medecin'
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_patients_cabinet_arrivee ON patients(cabinet_code, heure_arrivee)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_patients_medecin_id ON patients(medecin_id)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_patients_statut ON patients(statut)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_patients_heure_arrivee ON patients(heure_arrivee)
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS refresh_tokens (
        id SERIAL PRIMARY KEY,
        token_hash VARCHAR(64) NOT NULL UNIQUE,
        medecin_id INTEGER REFERENCES medecins(id) ON DELETE CASCADE,
        expires_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        revoked_at TIMESTAMP
      )
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_refresh_tokens_medecin ON refresh_tokens(medecin_id)
    `);
  });
}

module.exports = { pool, initDB, inTransaction };
