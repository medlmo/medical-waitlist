const { z } = require('zod');
const { AppError } = require('./errors');
const { normalizePhone } = require('./phone');

function validate(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    const message = result.error.issues.map((e) => e.message).join(', ');
    throw new AppError(message, 400);
  }
  return result.data;
}

const stripHtml = (v) => (typeof v === 'string' ? v.replace(/<[^>]*>/g, '').trim() : v);

const safeStr = (stringSchema) => z.preprocess(stripHtml, stringSchema);
const phone = z.string({ error: 'Téléphone requis' }).trim().max(40)
  .refine((value) => normalizePhone(value) !== null, 'Numéro de téléphone complet requis');

const schemas = {
  login: z.object({
    email: z.string({ required_error: 'Email requis' }).email('Email invalide'),
    password: z.string({ required_error: 'Mot de passe requis' }).min(1, 'Mot de passe requis'),
  }),

  register: z.object({
    email: z.string({ required_error: 'Email requis' }).email('Email invalide'),
    password: z.string({ required_error: 'Mot de passe requis' }).min(6, 'Le mot de passe doit contenir au moins 6 caractères'),
    nom: safeStr(z.string({ required_error: 'Nom requis' }).min(1, 'Nom requis')),
    prenom: safeStr(z.string({ required_error: 'Prénom requis' }).min(1, 'Prénom requis')),
    // Les onglets de l'ancienne version envoient aussi le champ masqué.
    nom_cabinet: z.preprocess(v => v === '' ? undefined : v, safeStr(z.string().min(1)).optional()),
    role: z.enum(['medecin', 'assistante']).optional(),
    cabinet_code: z.string().optional(),
  }),

  patient: z.object({
    nom: safeStr(z.string({ required_error: 'Nom requis' }).min(1, 'Nom requis')),
    prenom: safeStr(z.string({ required_error: 'Prénom requis' }).min(1, 'Prénom requis')),
    age: z.preprocess(
      (v) => typeof v === 'string' && /^\d+$/.test(v.trim()) ? Number(v) : v,
      z.number({ error: 'Âge requis entre 0 et 120 ans' }).int('Âge invalide').min(0, 'Âge invalide').max(120, 'Âge invalide')
    ),
    telephone: phone,
    motif: z.preprocess(
      (v) => (typeof v === 'string' ? v.replace(/<[^>]*>/g, '').trim().toLowerCase() : v),
      z.enum(['premier_contact', 'controle'], { errorMap: () => ({ message: "Motif invalide. Valeurs acceptées : premier_contact, controle" }) })
    ),
  }),

  verifyPatient: z.object({
    code: z.string({ error: 'Code requis' }).regex(/^\d{4}$/, 'Code à 4 chiffres requis'),
    telephone: phone,
    cabinet_code: z.string({ required_error: 'Code cabinet requis' }).min(1, 'Code cabinet requis'),
  }),

  updateStatut: z.object({
    statut: z.enum(['en_attente', 'en_consultation', 'termine', 'annule'], {
      errorMap: () => ({ message: 'Statut invalide' }),
    }),
  }),

  updateMedecin: z.object({
    nom: safeStr(z.string().min(1, 'Nom invalide')).optional(),
    prenom: safeStr(z.string().min(1, 'Prénom invalide')).optional(),
    email: z.string().email('Email invalide').optional(),
    nom_cabinet: safeStr(z.string().min(1, 'Nom du cabinet invalide')).optional(),
  }).refine((data) => Object.keys(data).length > 0, { message: 'Au moins un champ à modifier est requis' }),

  resetPassword: z.object({
    password: z.string({ required_error: 'Mot de passe requis' }).min(6, 'Le mot de passe doit contenir au moins 6 caractères'),
  }),

  adminLogin: z.object({
    email: z.string({ required_error: 'Email requis' }).email('Email invalide'),
    password: z.string({ required_error: 'Mot de passe requis' }).min(1, 'Mot de passe requis'),
  }),
};

module.exports = { validate, schemas };
