import { useCallback, useEffect, useRef, useState } from 'react';
import { isAxiosError } from 'axios';
import { patientsApi, type VerificationResult } from '../api/patients';
import { getApiErrorMessage } from '../api/http';

type Details = { code: string; telephone: string };
const key = (cabinet: string) => 'patient_session_' + cabinet;

function read(cabinet: string): Details | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key(cabinet)) || 'null');
    return typeof saved?.code === 'string' && typeof saved.telephone === 'string' ? saved : null;
  } catch { return null; }
}

function remember(cabinet: string, details?: Details) {
  try {
    if (details) sessionStorage.setItem(key(cabinet), JSON.stringify(details));
    else sessionStorage.removeItem(key(cabinet));
  } catch { /* Le suivi fonctionne aussi sans stockage local. */ }
}

function retrySeconds(value: unknown) {
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds > 0) return Math.ceil(seconds);
  const date = Date.parse(String(value));
  return Number.isFinite(date) ? Math.max(1, Math.ceil((date - Date.now()) / 1000)) : 900;
}

export function usePatientTracking(cabinet: string) {
  const [code, setCode] = useState('');
  const [telephone, setTelephone] = useState('');
  const [checkResult, setCheckResult] = useState<VerificationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [autoLoading, setAutoLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [limited, setLimited] = useState(false);
  const [deadline, setDeadline] = useState(0);
  const request = useRef<AbortController | null>(null);
  const tracking = useRef<Details | null>(null);

  const verify = useCallback(async (details: Details, automatic = false) => {
    if (!cabinet || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setDeadline(0);
    const schedule = (seconds: number) => {
      setCountdown(seconds);
      setDeadline(Date.now() + seconds * 1000);
    };
    try {
      const result = await patientsApi.verifyPatient(details.code, details.telephone, cabinet, controller.signal);
      if (controller.signal.aborted) return;
      setCheckResult(result);
      setLastRefresh(new Date());
      setError('');
      setLimited(false);
      tracking.current = details;
      remember(cabinet, details);
      schedule(180);
    } catch (err) {
      if (controller.signal.aborted) return;
      const response = isAxiosError(err) ? err.response : undefined;
      const blocked = response?.status === 429;
      setLimited(blocked);
      if (response?.status === 404 || response?.status === 400) {
        tracking.current = null;
        remember(cabinet);
        setCheckResult(null);
        setLastRefresh(null);
        setError(getApiErrorMessage(err, 'Dossier introuvable. Vérifiez vos informations.'));
      } else {
        setError(blocked ? 'Trop de tentatives. Veuillez patienter.'
          : automatic ? 'Actualisation impossible. Vérifiez votre connexion.'
          : 'Suivi indisponible. Vérifiez votre connexion et réessayez.');
        if (blocked) schedule(retrySeconds(response?.headers?.['retry-after']));
        else if (tracking.current) schedule(30);
      }
    } finally {
      if (!controller.signal.aborted) {
        request.current = null;
        setLoading(false);
        setAutoLoading(false);
      }
    }
  }, [cabinet]);

  useEffect(() => {
    const saved = cabinet && read(cabinet);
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

  useEffect(() => {
    if (!deadline) return;
    const timer = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setCountdown(left);
      if (left > 0) return;
      window.clearInterval(timer);
      setDeadline(0);
      setLimited(false);
      if (tracking.current) void verify(tracking.current, true);
      else setError('');
    }, 1000);
    return () => window.clearInterval(timer);
  }, [deadline, verify]);

  function handleCheck(e: React.FormEvent) {
    e.preventDefault();
    if (!limited) void verify({ code, telephone });
  }

  function retry() {
    if (!limited && tracking.current) void verify(tracking.current, true);
  }

  function handleReset() {
    request.current?.abort();
    request.current = null;
    tracking.current = null;
    remember(cabinet);
    setLoading(false);
    setCheckResult(null);
    setCode('');
    setTelephone('');
    setError(limited ? 'Trop de tentatives. Veuillez patienter.' : '');
    if (!limited) setDeadline(0);
    setLastRefresh(null);
  }

  return { code, setCode, telephone, setTelephone, checkResult, loading, autoLoading,
    error, lastRefresh, countdown, limited, handleCheck, handleReset, retry };
}
