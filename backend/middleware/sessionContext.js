// Le cookie authentifie. L'en-tête indique le compte que l'onglet affiche.
function sessionContext(account) {
  return [account.id, account.cabinet_code, account.role].join(':');
}

function requireContext(req, res, next) {
  const context = sessionContext({
    id: req.medecinId, cabinet_code: req.cabinetCode, role: req.userRole,
  });
  if (req.get('X-Staff-Context') !== context) {
    return res.status(409).json({
      success: false, code: 'SESSION_CHANGED', error: 'Le compte actif a changé. Actualisez la page.',
    });
  }
  res.set('Cache-Control', 'no-store');
  res.set('X-Staff-Context', context);
  next();
}

module.exports = { sessionContext, requireContext };
