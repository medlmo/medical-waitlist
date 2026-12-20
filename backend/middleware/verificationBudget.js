const { ipKeyGenerator } = require('express-rate-limit');

// Réserver les tentatives en cours et attendre leur résultat avant de refuser
// un autre patient du même réseau. Seuls les échecs consomment le quota.
const byNetwork = new Map();
const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60_000;

function verificationBudget(req, res, next) {
  const key = ipKeyGenerator(req.ip);
  let bucket = byNetwork.get(key);
  if (!bucket) {
    bucket = { failures: 0, expires: 0, active: 0, queue: [] };
    byNetwork.set(key, bucket);
  }

  const ticket = { res, next };
  bucket.queue.push(ticket);
  ticket.timeout = setTimeout(() => {
    const index = bucket.queue.indexOf(ticket);
    if (index < 0) return;
    bucket.queue.splice(index, 1);
    if (!res.destroyed) {
      res.set('Retry-After', '5').status(429).json({
        success: false, error: 'Suivi très sollicité. Réessayez dans quelques secondes.',
      });
    }
  }, 5000);
  drain(key, bucket);
}

function drain(key, bucket) {
  if (bucket.expires <= Date.now()) bucket.failures = 0;
  while (bucket.queue.length) {
    if (bucket.active + bucket.failures >= MAX_FAILURES && bucket.active) return;
    const { res, next, timeout } = bucket.queue.shift();
    clearTimeout(timeout);
    if (res.destroyed) continue;
    if (bucket.failures >= MAX_FAILURES) {
      const seconds = Math.max(1, Math.ceil((bucket.expires - Date.now()) / 1000));
      res.set('Retry-After', String(seconds)).status(429).json({
        success: false, error: 'Trop de tentatives. Veuillez patienter.',
      });
      continue;
    }
    bucket.active++;
    // « close » couvre la fin normale et les connexions interrompues.
    res.once('close', () => {
      bucket.active--;
      if (res.statusCode === 400 || res.statusCode === 404) {
        if (bucket.expires <= Date.now()) {
          bucket.failures = 0;
          bucket.expires = Date.now() + WINDOW_MS;
        }
        bucket.failures++;
      }
      drain(key, bucket);
    });
    next();
  }
  if (!bucket.active && !bucket.failures) byNetwork.delete(key);
}

setInterval(() => {
  for (const [key, bucket] of byNetwork) {
    if (!bucket.active && !bucket.queue.length && bucket.expires <= Date.now()) byNetwork.delete(key);
  }
}, 60_000).unref();

module.exports = { verificationBudget };
