export type PatientSessionDetails = {
  code: string;
  telephone: string;
};

const sessionKey = (cabinet: string) => `patient_session_${cabinet}`;

export function loadPatientSession(cabinet: string): PatientSessionDetails | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(sessionKey(cabinet)) || 'null');
    return typeof saved?.code === 'string' && typeof saved.telephone === 'string' ? saved : null;
  } catch {
    return null;
  }
}

export function savePatientSession(cabinet: string, details: PatientSessionDetails) {
  try {
    sessionStorage.setItem(sessionKey(cabinet), JSON.stringify(details));
  } catch {
    // Le suivi reste disponible si le stockage du navigateur est désactivé.
  }
}

export function clearPatientSession(cabinet: string) {
  try {
    sessionStorage.removeItem(sessionKey(cabinet));
  } catch {
    // Le stockage du navigateur peut être indisponible.
  }
}
