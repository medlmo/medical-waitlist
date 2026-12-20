const { pool } = require('./db');
const { deleteOldPatients } = require('./repositories/patientRepository');
const { cleanupExpired: cleanupRefreshTokens } = require('./repositories/refreshTokenRepository');

async function runCleanup() {
  const results = await Promise.allSettled([
    deleteOldPatients(),
    cleanupRefreshTokens(),
  ]);
  const [patients, tokens] = results;

  if (patients.status === 'fulfilled') {
    console.log(`[Cleanup] ${patients.value} patient(s) supprimé(s) (données J-2 et plus)`);
  }
  if (tokens.status === 'fulfilled') {
    console.log(`[Cleanup] ${tokens.value} jeton(s) expiré(s) ou révoqué(s) supprimé(s)`);
  }

  const failures = results.filter((result) => result.status === 'rejected');
  if (failures.length) {
    throw new AggregateError(failures.map((failure) => failure.reason), 'Échec de la purge');
  }
}

if (require.main === module) {
  const cleanup = process.env.DATABASE_URL
    ? runCleanup()
    : Promise.reject(new Error('DATABASE_URL est nécessaire à la purge'));
  cleanup
    .finally(() => pool.end())
    .catch((error) => {
      console.error('[Cleanup]', error);
      process.exitCode = 1;
    });
}

module.exports = { runCleanup };
