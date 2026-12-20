const express = require('express');
const medecinService = require('../services/medecinService');
const { asyncHandler, AppError } = require('../errors');
const { requireDoctor } = require('../middleware/auth');

const { sessionContext } = require('../middleware/sessionContext');
const refreshRepo = require('../repositories/refreshTokenRepository');

const router = express.Router();

router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

function checkContext(req, account) {
  const expected = req.get('X-Staff-Context');
  if (expected && account && sessionContext(account) !== expected) {
    throw new AppError('La session active a changé.', 409);
  }
}

const isProduction = process.env.NODE_ENV === 'production';

const ACCESS_COOKIE = 'doctor_token';
const REFRESH_COOKIE = 'doctor_refresh';

const ACCESS_OPTIONS = {
  httpOnly: true,
  sameSite: 'strict',
  secure: isProduction,
  path: '/',
  maxAge: 15 * 60 * 1000,
};

const REFRESH_OPTIONS = {
  httpOnly: true,
  sameSite: 'strict',
  secure: isProduction,
  path: '/api/auth',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { medecin, accessToken, refreshToken } = await medecinService.login(req.body, req.ip);
    res.cookie(ACCESS_COOKIE, accessToken, ACCESS_OPTIONS);
    res.cookie(REFRESH_COOKIE, refreshToken, REFRESH_OPTIONS);
    res.json({ success: true, medecin });
  })
);

router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const raw = req.cookies?.[REFRESH_COOKIE];
    const { accessToken, account } = await medecinService.refreshAccessToken(raw);
    checkContext(req, account);
    res.cookie(ACCESS_COOKIE, accessToken, ACCESS_OPTIONS);
    res.json({ success: true });
  })
);

router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const raw = req.cookies?.[REFRESH_COOKIE];
    if (raw) {
      checkContext(req, await refreshRepo.findByToken(raw));
      await refreshRepo.revokeByToken(raw);
    }
    res.clearCookie(ACCESS_COOKIE, { path: '/' });
    res.clearCookie(REFRESH_COOKIE, { path: '/api/auth' });
    res.json({ success: true });
  })
);

router.get(
  '/me',
  requireDoctor,
  asyncHandler(async (req, res) => {
    const medecin = await medecinService.getMe(req.medecinId);
    res.json({ success: true, medecin });
  })
);

module.exports = router;
