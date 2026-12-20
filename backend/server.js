const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const { verificationBudget } = require('./middleware/verificationBudget');
const { initDB } = require('./db');
const patientRoutes = require('./routes/patients');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const { errorMiddleware } = require('./errors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

const allowedOrigins = [
  'http://localhost:5000',
  'http://0.0.0.0:5000',
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (
      allowedOrigins.includes(origin) ||
      origin.endsWith('.replit.dev') ||
      origin.endsWith('.replit.app')
    ) {
      return callback(null, true);
    }
    return callback(new Error('Origine non autorisée par CORS'));
  },
  credentials: true,
}));

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
    },
  },
}));
app.use(cookieParser());
app.use(express.json({ limit: '10kb' }));

// Plafond de trafic indépendant du quota de 10 vérifications incorrectes.
const verifyLimiter = rateLimit({
  windowMs: 60_000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Suivi très sollicité. Réessayez dans un instant.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Trop de tentatives de connexion. Veuillez réessayer dans 15 minutes.' },
});

app.post('/api/patients/verifier', verifyLimiter, verificationBudget);
app.use('/api/auth/login', authLimiter);
app.use('/api/admin/login', authLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', patientRoutes);
app.use(errorMiddleware);

const distPath = path.join(__dirname, '../dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

const startServer = async () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32 || secret === 'fallback-secret-change-me') {
    console.error('[SÉCURITÉ] JWT_SECRET absent ou trop faible — démarrage refusé');
    process.exit(1);
  }
  const encKey = process.env.ENCRYPTION_KEY;
  if (!encKey || encKey.length !== 64 || !/^[0-9a-f]+$/i.test(encKey)) {
    console.error('[SÉCURITÉ] ENCRYPTION_KEY absent ou invalide (doit être 64 caractères hexadécimaux) — démarrage refusé');
    process.exit(1);
  }
  await initDB();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Serveur demarre sur le port ${PORT}`);
  });
};

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Impossible de demarrer le serveur:', err);
    process.exit(1);
  });
}

module.exports = { app, startServer };
