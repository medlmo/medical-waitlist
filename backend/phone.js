function normalizePhone(value) {
  if (typeof value !== 'string') return null;
  const compact = value.replace(/[\s().-]/g, '');
  const number = compact.startsWith('00') ? '+' + compact.slice(2) : compact;
  return /^(?:\+[1-9]\d{7,14}|\d{8,15})$/.test(number) ? number : null;
}

module.exports = { normalizePhone };
