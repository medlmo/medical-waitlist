const repository = require('../repositories/patientRepository');
const medecinRepository = require('../repositories/medecinRepository');
const { AppError } = require('../errors');
const { validate, schemas } = require('../validation');
const { normalizePhone } = require('../phone');

const addPatient = async (payload, medecinId, cabinetCode) => {
  const safePayload = validate(schemas.patient, payload);
  return repository.createPatient({ ...safePayload, medecinId, cabinetCode });
};

const getDashboard = async (cabinetCode) => {
  const [patients, historique, stats] = await Promise.all([
    repository.getPatientsForToday(cabinetCode),
    repository.getHistoryForToday(cabinetCode),
    repository.getStatsForToday(cabinetCode),
  ]);
  return {
    enAttente: patients.filter((p) => p.statut === 'en_attente'),
    enConsultation: patients.filter((p) => p.statut === 'en_consultation'),
    historique,
    stats,
  };
};

const callNextPatient = (cabinetCode) =>
  repository.transitionPatient(cabinetCode, 'en_consultation');

const updateStatus = async (id, rawStatut, cabinetCode) => {
  if (!/^\d+$/.test(String(id)) || Number(id) < 1 || Number(id) > 2147483647) {
    throw new AppError('Identifiant patient invalide', 400);
  }
  const { statut } = validate(schemas.updateStatut, { statut: rawStatut });
  return repository.transitionPatient(cabinetCode, statut, id);
};

const verifyPatient = async (rawPayload) => {
  const { code, telephone, cabinet_code } = validate(schemas.verifyPatient, rawPayload);
  const cabinetCodeUpper = cabinet_code.toUpperCase();
  const cabinet = await medecinRepository.findByCabinetCode(cabinetCodeUpper);
  if (!cabinet) {
    throw new AppError('Cabinet introuvable', 404);
  }

  const patient = await repository.findPatientForVerification({
    code,
    normalizedPhone: normalizePhone(telephone),
    cabinetCode: cabinetCodeUpper,
  });

  if (!patient) {
    throw new AppError('Patient non trouvé', 404);
  }

  const estimate = patient.statut === 'en_attente'
    ? await repository.getWaitingEstimate(patient.id, cabinetCodeUpper)
    : patient;
  if (!estimate) throw new AppError('Patient non trouvé', 404);
  const waiting = estimate.statut === 'en_attente';
  return {
    statut: estimate.statut,
    cabinet: { nom_cabinet: cabinet.nom_cabinet },
    position: waiting ? estimate.position : null,
    tempsAttente: waiting ? waitingMinutes(estimate) : null,
  };
};

function waitingMinutes({ position, moyenne, active, ecoulees }) {
  const duration = Math.max(1, Number(moyenne ?? 15));
  if (!active) return Math.ceil(position * duration);
  // Si la consultation a dépassé la moyenne, sa durée restante est inconnue.
  if (ecoulees == null || Number(ecoulees) >= duration) return null;
  const remaining = duration - Math.max(0, Number(ecoulees));
  return Math.ceil(position * duration + remaining);
}

const getDailyBilan = async (cabinetCode) => repository.getDailyBilan(cabinetCode);

module.exports = { addPatient, getDashboard, callNextPatient, updateStatus, verifyPatient, getDailyBilan };
