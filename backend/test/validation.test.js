const assert = require('node:assert/strict');
const test = require('node:test');
const { normalizePhone } = require('../phone');
const { validate, schemas } = require('../validation');

test('la vérification normalise les séparateurs et les préfixes internationaux', () => {
  assert.equal(normalizePhone('+33 (6) 00 00 00 00'), normalizePhone('0033 6 00 00 00 00'));
  assert.equal(normalizePhone('06 00-00.00 00'), '0600000000');
});

test('Zod renvoie une erreur 400 pour un téléphone incomplet ou un code non numérique', () => {
  const request = { code: '1234', cabinet_code: 'CAB123', telephone: '12' };
  assert.throws(() => validate(schemas.verifyPatient, request), { statusCode: 400 });
  assert.throws(() => validate(schemas.verifyPatient, {
    ...request, code: 'abcd', telephone: '0600000000',
  }), { statusCode: 400 });
});

test('un âge manquant ou invalide ne devient pas zéro', () => {
  const payload = { nom: 'Test', prenom: 'Camille', telephone: '0600000000', motif: 'controle' };
  for (const age of [undefined, null, '', '   ', false, [], -1, 1.2, '3 ans', 121]) {
    assert.throws(() => validate(schemas.patient, { ...payload, age }), { statusCode: 400 });
  }
  for (const age of [0, '0', 1, ' 45 ', 120]) {
    assert.equal(validate(schemas.patient, { ...payload, age }).age, Number(age));
  }
});
