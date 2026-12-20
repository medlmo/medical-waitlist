import { useCallback, useEffect, useRef, useState } from 'react';
import { isAxiosError } from 'axios';
import { patientsApi, type VerificationResult } from '../api/patients';
import { getApiErrorMessage } from '../api/http';
import {
  clearPatientSession,
  loadPatientSession,
  savePatientSession,
  type PatientSessionDetails,
} from './patient/patientSession';
import { retryAfterSeconds, usePatientRefresh } from './patient/usePatientRefresh';

export function usePatientTracking(cabinet: string) {
  const [code, setCode] = useState('');
  const [telephone, setTelephone] = useState('');
  const [checkResult, setCheckResult] = useState<VerificationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [autoLoading, setAutoLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [limited, setLimited] = useState(false);
  const request = useRef<AbortController | null>(null);
  const tracking = useRef<PatientSessionDetails | null>(null);
  const verifyRef = useRef<(details: PatientSessionDetails, automatic?: boolean) => Promise<void>>(
    async () => undefined,
  );
  const { countdown, scheduleRefresh, cancelRefresh } = usePatientRefresh(() => {
    setLimited(false);
    if (tracking.current) void verifyRef.current(tracking.current, true);
    else setError('');
  });

  const verify = useCallback(async (details: PatientSessionDetails, automatic = false) => {
    if (!cabinet || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    cancelRefresh();
    try {
      const result = await patientsApi.verifyPatient(details.code, details.telephone, cabinet, controller.signal);
      if (controller.signal.aborted) return;
      setCheckResult(result);
      setLastRefresh(new Date());
      setError('');
      setLimited(false);
      tracking.current = details;
      savePatientSession(cabinet, details);
      scheduleRefresh(180);
    } catch (err) {
      if (controller.signal.aborted) return;
      const response = isAxiosError(err) ? err.response : undefined;
      const blocked = response?.status === 429;
      setLimited(blocked);
      if (response?.status === 404 || response?.status === 400) {
        tracking.current = null;
        clearPatientSession(cabinet);
        setCheckResult(null);
        setLastRefresh(null);
        setError(getApiErrorMessage(err, 'Dossier introuvable. Vérifiez vos informations.'));
      } else {
        setError(blocked ? 'Trop de tentatives. Veuillez patienter.'
          : automatic ? 'Actualisation impossible. Vérifiez votre connexion.'
          : 'Suivi indisponible. Vérifiez votre connexion et réessayez.');
        if (blocked) scheduleRefresh(retryAfterSeconds(response?.headers?.['retry-after']));
        else if (tracking.current) scheduleRefresh(30);
      }
    } finally {
      if (!controller.signal.aborted) {
        request.current = null;
        setLoading(false);
        setAutoLoading(false);
      }
    }
  }, [cabinet, cancelRefresh, scheduleRefresh]);
  verifyRef.current = verify;

  useEffect(() => {
    const saved = cabinet && loadPatientSession(cabinet);
    if (saved) {
      setCode(saved.code);
      setTelephone(saved.telephone);
      setAutoLoading(true);
      void verify(saved, true);
    }
    return () => {
      request.current?.abort();
      request.current = null;
    };
  }, [cabinet, verify]);

  function handleCheck(event: React.FormEvent) {
    event.preventDefault();
    if (!limited) void verify({ code, telephone });
  }

  function retry() {
    if (!limited && tracking.current) void verify(tracking.current, true);
  }

  function handleReset() {
    request.current?.abort();
    request.current = null;
    tracking.current = null;
    clearPatientSession(cabinet);
    setLoading(false);
    setCheckResult(null);
    setCode('');
    setTelephone('');
    setError(limited ? 'Trop de tentatives. Veuillez patienter.' : '');
    if (!limited) cancelRefresh();
    setLastRefresh(null);
  }

  return { code, setCode, telephone, setTelephone, checkResult, loading, autoLoading,
    error, lastRefresh, countdown, limited, handleCheck, handleReset, retry };
}
