import { apiClient } from './http';
import { notifySession, sessionLock } from './session';

export interface Medecin {
  id: number;
  email: string;
  nom: string;
  prenom: string;
  nom_cabinet: string;
  cabinet_code: string;
  role: 'medecin' | 'assistante';
  created_at: string;
}

export type PatientStatus = 'en_attente' | 'en_consultation' | 'termine' | 'annule';

export interface Patient {
  id: number;
  medecin_id: number | null;
  nom: string;
  prenom: string;
  age: number;
  telephone: string;
  motif: string;
  code: string;
  statut: PatientStatus;
  heure_arrivee: string;
  heure_appel: string | null;
  heure_fin: string | null;
}

export interface Stats {
  en_attente: number;
  en_consultation: number;
  traites: number;
  termines: number;
}

export interface Bilan {
  total_patients: number;
  termines: number;
  annules: number;
  premier_contact: number;
  controle: number;
  duree_moyenne_minutes: number | null;
}

export interface DashboardData {
  enAttente: Patient[];
  enConsultation: Patient[];
  historique: Patient[];
  stats: Stats;
}

export interface VerificationResult {
  statut: PatientStatus;
  cabinet: { nom_cabinet: string };
  position: number | null;
  tempsAttente: number | null;
}

function context(account: Medecin) {
  return [account.id, account.cabinet_code, account.role].join(':');
}

export const authApi = {
  login(email: string, password: string): Promise<{ medecin: Medecin }> {
    return sessionLock('staff', async () => {
      const response = await apiClient.post('/auth/login', { email, password });
      notifySession('staff');
      return response.data;
    });
  },

  logout(account: Medecin) {
    return sessionLock('staff', async () => {
      await apiClient.post('/auth/logout', {}, { headers: { 'X-Staff-Context': context(account) } });
      notifySession('staff');
    });
  },

  async getMe(signal?: AbortSignal): Promise<Medecin> {
    const response = await apiClient.get('/auth/me', { signal });
    return response.data.medecin;
  },
};

export class SessionChanged extends Error {}

export function staffApi(account: Medecin, signal: AbortSignal) {
  const expected = context(account);
  async function request<T>(method: 'get' | 'post' | 'patch', url: string, data?: unknown): Promise<T> {
    const response = await apiClient.request<T>({
      method, url, data, signal, headers: { 'X-Staff-Context': expected },
    });
    if (signal.aborted || response.headers['x-staff-context'] !== expected) throw new SessionChanged();
    return response.data;
  }
  return {
    getDashboardData: () => request<DashboardData>('get', '/dashboard'),
    async addPatient(payload: Pick<Patient, 'nom' | 'prenom' | 'age' | 'telephone' | 'motif'>) {
      return (await request<{ patient: Patient }>('post', '/patients', payload)).patient;
    },
    async callNext() {
      return (await request<{ patient: Patient }>('post', '/patients/appeler-suivant')).patient;
    },
    async updateStatus(id: number, statut: PatientStatus) {
      return (await request<{ patient: Patient }>('patch', `/patients/${id}/statut`, { statut })).patient;
    },
    async getBilan() {
      return (await request<{ bilan: Bilan }>('get', '/bilan')).bilan;
    },
  };
}

export const patientsApi = {
  async verifyPatient(code: string, telephone: string, cabinet_code: string, signal?: AbortSignal) {
    const response = await apiClient.post('/patients/verifier', { code, telephone, cabinet_code }, { signal });
    return response.data as VerificationResult;
  },
};
