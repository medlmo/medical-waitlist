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
