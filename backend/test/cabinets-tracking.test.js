const test = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { schemas } = require('../validation');

test('le champ cabinet vide des anciennes interfaces ne bloque plus une assistante', () => {
  const account = {
    email: 'assistante@example.test', nom: 'Test', prenom: 'Zoé',
    role: 'assistante', password: 'exemple-test', cabinet_code: 'ABC123',
  };
  for (const payload of [account, { ...account, nom_cabinet: '' }]) {
    assert.equal(schemas.register.parse(payload).nom_cabinet, undefined);
  }
});

const testUrl = process.env.TEST_DATABASE_URL;
test('parcours sur base neuve', { skip: !testUrl && 'TEST_DATABASE_URL requis' }, async t => {
  const schema = 'test_suivi_' + randomBytes(8).toString('hex');
  const url = new URL(testUrl);
  url.searchParams.set('options', '-c search_path=' + schema);
  const secret = () => randomBytes(32).toString('hex');
  Object.assign(process.env, {
    DATABASE_URL: url.href, NODE_ENV: 'test', ENCRYPTION_KEY: secret(), JWT_SECRET: secret(),
    ADMIN_EMAIL: 'admin@example.test', ADMIN_PASSWORD: secret(),
  });
  const { pool, initDB } = require('../db');
  await pool.query('CREATE SCHEMA ' + schema);
  t.after(async () => {
    try { await pool.query('DROP SCHEMA ' + schema + ' CASCADE'); }
    finally { await pool.end(); }
  });
  assert.equal((await pool.query('SELECT current_schema() AS s')).rows[0].s, schema);
  await initDB();
  const { app } = require('../server');
  const request = require('supertest');
  const admin = request.agent(app);
  const browser = request.agent(app);
  const password = secret();
  const context = account => [account.id, account.cabinet_code, account.role].join(':');
  await admin.post('/api/admin/login').send({
    email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD,
  }).expect(200);
  async function create(name, fields) {
    const response = await admin.post('/api/admin/medecins').send({
      nom: 'Test', prenom: name, email: name + '@example.test', password, ...fields,
    }).expect(201);
    return response.body.medecin;
  }
  const a = await create('docteur', { role: 'medecin', nom_cabinet: 'Cabinet A' });
  const b = await create('autre', { role: 'medecin', nom_cabinet: 'Cabinet B' });
  const assistantA = await create('zoe', { role: 'assistante', cabinet_code: a.cabinet_code });
  const assistantB = await create('lea', { role: 'assistante', cabinet_code: b.cabinet_code, nom_cabinet: '' });
  const login = account => browser.post('/api/auth/login').send({ email: account.email, password }).expect(200);
  const patient = { nom: 'Test', prenom: 'Exemple', age: 27, telephone: '0600000000', motif: 'controle' };
  const header = 'X-Staff-Context';
  const add = account => browser.post('/api/patients').set(header, context(account)).send(patient);
  await login(assistantA);
  await t.test('un changement de compte bloque lectures, écritures et déconnexion de l’ancien onglet', async () => {
    await login(assistantB);
    await browser.get('/api/dashboard').set(header, context(assistantA)).expect(409);
    await browser.get('/api/bilan').set(header, context(assistantA)).expect(409);
    await add(assistantA).expect(409);
    await browser.post('/api/patients').send(patient).expect(409);
    await browser.post('/api/patients/appeler-suivant').set(header, context(assistantA)).expect(409);
    await browser.patch('/api/patients/1/statut').set(header, context(assistantA)).send({ statut: 'annule' }).expect(409);
    await browser.post('/api/auth/refresh').set(header, context(assistantA)).expect(409);
    await browser.post('/api/auth/logout').set(header, context(assistantA)).expect(409);
    const response = await browser.get('/api/dashboard').set(header, context(assistantB)).expect(200);
    assert.equal(response.headers['x-staff-context'], context(assistantB));
    assert.deepEqual(response.body.enAttente, []);
    await browser.post('/api/auth/refresh').set(header, context(assistantB)).expect(200);
  });
  await login(assistantA);
  const people = [];
  for (let i = 0; i < 3; i++) people.push((await add(assistantA).expect(200)).body.patient);
  const verify = person => request(app).post('/api/patients/verifier').send({
    code: person.code, telephone: patient.telephone, cabinet_code: a.cabinet_code,
  });
  await t.test('même heure, consultation en cours, moyenne et dépassement', async () => {
    await pool.query('UPDATE patients SET heure_arrivee = CURRENT_DATE');
    assert.equal((await verify(people[1]).expect(200)).body.position, 1);
    const call = () => browser.post('/api/patients/appeler-suivant').set(header, context(assistantA));
    const results = await Promise.all([call(), call()]);
    assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
    const elapsed = minutes => pool.query(
      "UPDATE patients SET heure_appel = LOCALTIMESTAMP - $1 * INTERVAL '1 minute' WHERE id = $2",
      [minutes, people[0].id]
    );
    await elapsed(4);
    const first = (await verify(people[1]).expect(200)).body;
    assert.equal(first.position, 0);
    assert.equal(first.tempsAttente, 11);
    assert.equal((await verify(people[2])).body.tempsAttente, 26);
    await elapsed(16);
    assert.equal((await verify(people[1])).body.tempsAttente, null);
    await pool.query("UPDATE patients SET statut = 'termine', heure_fin = heure_appel + INTERVAL '12 minutes' WHERE id = $1", [people[0].id]);
    assert.equal((await verify(people[2])).body.tempsAttente, 12);
    assert.equal((await verify(people[0])).body.tempsAttente, null);
  });
  await t.test('suivis valides sur le même réseau et limite des tentatives invalides', async () => {
    for (let i = 0; i < 18; i++) await verify(people[i % 3]).expect(200);
    await Promise.all(Array.from({ length: 18 }, (_, i) => verify(people[i % 3]).expect(200)));
    const attempts = await Promise.all(Array.from({ length: 14 }, () => verify({ code: '0000' })));
    assert.equal(attempts.filter(r => r.status === 404).length, 10);
    assert.equal(attempts.filter(r => r.status === 429).length, 4);
    const blocked = await verify({ code: '0000' }).expect(429);
    assert.ok(Number(blocked.headers['retry-after']) > 0);
  });
});
