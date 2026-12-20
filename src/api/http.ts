import axios from 'axios';
import { sessionLock } from './session';

export const apiClient = axios.create({
  baseURL: '/api',
  timeout: 10000,
  withCredentials: true,
});

let refreshing: Promise<unknown> | null = null;
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const cfg = error.config;
    const context = cfg?.headers?.['X-Staff-Context'];
    const renew = cfg?.url === '/auth/me' || (context && !cfg.url.startsWith('/auth/'));
    if (error.response?.status !== 401 || !renew || cfg._retry || cfg.signal?.aborted) {
      throw error;
    }
    cfg._retry = true;
    try {
      refreshing ??= sessionLock('staff', async () => {
        if (cfg.signal?.aborted) throw error;
        return apiClient.post('/auth/refresh', {}, {
          headers: context ? { 'X-Staff-Context': context } : {},
        });
      }).finally(() => { refreshing = null; });
      await refreshing;
    } catch {
      throw error;
    }
    // Le contexte d'origine doit rester inchangé, même après un renouvellement.
    if (cfg.signal?.aborted) throw error;
    return apiClient(cfg);
  }
);

export const getApiErrorMessage = (
  error: unknown,
  fallback = 'Une erreur est survenue. Veuillez réessayer.'
) => {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.error || fallback;
  }
  return fallback;
};
