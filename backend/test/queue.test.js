const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const test = require('node:test');

const testUrl = process.env.TEST_DATABASE_URL;

test('file et comptes sur PostgreSQL', { skip: !testUrl && 'TEST_DATABASE_URL requis' }, async (t) => {
  const schema = 'test_file_' + randomBytes(8).toString('hex');
  const url = new URL(testUrl);
  url.searchParams.set('options', '-c search_path=' + schema);
  process.env.DATABASE_URL = url.href;
  process.env.ENCRYPTION_KEY = randomBytes(32).toString('hex');

  const { pool, initDB } = require('../db');
  const accounts = require('../repositories/medecinRepository');
  const queue = require('../services/patientService');
  const staff = require('../services/medecinService');
  await pool.query(`CREATE SCHEMA ${schema}`);
  t.after(async () => {
    try {
      await pool.query(`DROP SCHEMA ${schema} CASCADE`);
    } finally {
      await pool.end();
    }
  });

  const person = { nom: 'Exemple', prenom: 'Camille', age: 0, telephone: '0600000000', motif: 'controle' };
  const cabinet = 'ABC123';

  await t.test('migration des anciens comptes, doublons et dossiers sans rattachement', async () => {
    await pool.query(`
      CREATE TABLE medecins (
        id SERIAL PRIMARY KEY, email TEXT UNIQUE, password_hash TEXT, nom TEXT, prenom TEXT,
        nom_cabinet TEXT NOT NULL, cabinet_code VARCHAR(10) NOT NULL, role TEXT, created_at TIMESTAMP
      );
      CREATE TABLE patients (
        id SERIAL PRIMARY KEY, medecin_id INTEGER REFERENCES medecins(id) ON DELETE CASCADE,
        nom TEXT, prenom TEXT, age INTEGER, telephone TEXT, motif TEXT, code TEXT, statut VARCHAR(20),
        heure_arrivee TIMESTAMP DEFAULT CURRENT_TIMESTAMP, heure_appel TIMESTAMP, heure_fin TIMESTAMP
      );
      INSERT INTO medecins (nom_cabinet, cabinet_code, role) VALUES
        ('Ancien nom', 'ABC123', 'assistante'), ('Cabinet A', 'ABC123', 'medecin');
      INSERT INTO patients (medecin_id, statut, heure_appel, heure_fin) VALUES
        (1, 'en_consultation', NOW() - INTERVAL '30 minutes', NULL),
        (1, 'en_consultation', NOW(), NOW()),
        (NULL, 'en_attente', NULL, NULL);
    `);
    await initDB();
    await initDB();
    assert.equal((await accounts.findById(1)).nom_cabinet, 'Cabinet A');
    const dashboard = await queue.getDashboard(cabinet);
    assert.deepEqual(dashboard.enConsultation.map(p => p.id), [2]);
    assert.deepEqual(dashboard.enAttente.map(p => p.id), [1]);
    assert.equal(dashboard.enAttente[0].heure_appel, null);
    assert.equal(dashboard.enConsultation[0].heure_fin, null);
    await queue.updateStatus(2, 'termine', cabinet);
    await queue.updateStatus(1, 'annule', cabinet);
  });

  const { medecin } = await staff.register({
    email: 'test@example.test', password: 'mot-de-passe-test', nom: 'Test', prenom: 'Alex',
    role: 'medecin', nom_cabinet: 'Cabinet B',
  });
  const other = medecin.cabinet_code;
  const { medecin: assistant } = await staff.register({
    email: 'staff@example.test', password: 'mot-de-passe-test', nom: 'Test', prenom: 'Zoé',
    role: 'assistante', cabinet_code: other,
  });
  const otherRecord = await queue.addPatient(person, assistant.id, other);

  await t.test('les dossiers restent au cabinet après suppression du compte de saisie', async () => {
    const record = await queue.addPatient(person, 1, cabinet);
    await accounts.deleteMedecin(1);
    const dashboard = await queue.getDashboard(cabinet);
    assert.equal(dashboard.enAttente[0].id, record.id);
    assert.equal(dashboard.enAttente[0].medecin_id, null);
    assert.equal(dashboard.historique.length, 2);
    assert.equal((await queue.getDashboard(other)).enAttente.length, 1);
    const status = await queue.verifyPatient({ code: record.code, telephone: person.telephone, cabinet_code: cabinet });
    assert.equal(status.statut, 'en_attente');
    await assert.rejects(queue.updateStatus(record.id, 'annule', other), { statusCode: 404 });
  });

  await t.test('deux parcours simultanés gardent une seule consultation par cabinet', async () => {
    const second = await queue.addPatient(person, assistant.id, other);
    const results = await Promise.allSettled([
      queue.callNextPatient(other),
      queue.updateStatus(second.id, 'en_consultation', other),
      queue.callNextPatient(cabinet),
    ]);
    assert.equal(results[2].status, 'fulfilled');
    const conflicts = results.filter(r => r.status === 'rejected');
    assert.equal(conflicts.length, 1);
    assert.equal(conflicts[0].reason.statusCode, 409);
    const dashboard = await queue.getDashboard(other);
    assert.equal(dashboard.enConsultation.length, 1);
    assert.equal(dashboard.enAttente.length, 1);
    await assert.rejects(queue.updateStatus(dashboard.enAttente[0].id, 'termine', other), { statusCode: 409 });
    await queue.updateStatus(dashboard.enConsultation[0].id, 'termine', other);
    await queue.updateStatus(dashboard.enAttente[0].id, 'annule', other);
    for (const id of [second.id, otherRecord.id]) {
      const reopened = await queue.updateStatus(id, 'en_attente', other);
      assert.equal(reopened.heure_fin, null);
      assert.equal(reopened.heure_appel, null);
    }
    const calls = await Promise.allSettled([queue.callNextPatient(other), queue.callNextPatient(other)]);
    assert.equal(calls.filter(r => r.status === 'fulfilled').length, 1);
    assert.equal(calls.find(r => r.status === 'rejected').reason.statusCode, 409);
  });

  await t.test('une consultation qui passe minuit reste visible et peut être clôturée', async () => {
    const current = (await queue.getDashboard(other)).enConsultation[0];
    await pool.query("UPDATE patients SET heure_arrivee = CURRENT_DATE - INTERVAL '1 day' WHERE id = $1", [current.id]);
    assert.equal((await queue.getDashboard(other)).enConsultation[0].id, current.id);
    await assert.rejects(queue.callNextPatient(other), { statusCode: 409 });
    await queue.updateStatus(current.id, 'termine', other);
    assert.equal((await queue.callNextPatient(other)).statut, 'en_consultation');
  });

  await t.test('le cabinet et le suivi existent après le départ du dernier membre', async () => {
    const current = (await queue.getDashboard(other)).enConsultation[0];
    await accounts.updateMedecin(medecin.id, { nom_cabinet: 'Nouveau nom' });
    assert.equal((await accounts.findById(assistant.id)).nom_cabinet, 'Nouveau nom');
    await accounts.deleteMedecin(assistant.id);
    await accounts.deleteMedecin(medecin.id);
    const verification = await queue.verifyPatient({
      cabinet_code: other, code: current.code, telephone: person.telephone,
    });
    assert.equal(verification.cabinet.nom_cabinet, 'Nouveau nom');
    assert.equal(verification.statut, 'en_consultation');
  });
});
