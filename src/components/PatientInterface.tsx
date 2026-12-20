import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { Clock, AlertCircle, CheckCircle2, Users, RefreshCw, Smartphone, MapPin, Shield } from 'lucide-react';
import { getApiErrorMessage } from '../api/http';
import { patientsApi, type VerificationResult } from '../api/patients';

const SESSION_KEY = (cabinetCode: string) => `patient_session_${cabinetCode}`;

function saveSession(cabinetCode: string, code: string, telephone: string) {
  sessionStorage.setItem(SESSION_KEY(cabinetCode), JSON.stringify({ code, telephone }));
}

function loadSession(cabinetCode: string): { code: string; telephone: string } | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY(cabinetCode));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function clearSession(cabinetCode: string) {
  sessionStorage.removeItem(SESSION_KEY(cabinetCode));
}

export default function PatientInterface() {
  const { cabinet_code } = useParams<{ cabinet_code?: string }>();

  const [code, setCode] = useState('');
  const [telephone, setTelephone] = useState('');
  const [checkResult, setCheckResult] = useState<VerificationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [autoLoading, setAutoLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [countdown, setCountdown] = useState(180);
  const codeRef = useRef(code);
  const telephoneRef = useRef(telephone);
  const cabinetCodeRef = useRef(cabinet_code);

  useEffect(() => { codeRef.current = code; }, [code]);
  useEffect(() => { telephoneRef.current = telephone; }, [telephone]);
  useEffect(() => { cabinetCodeRef.current = cabinet_code; }, [cabinet_code]);

  const refreshPosition = useCallback(async () => {
    const code = codeRef.current;
    const telephone = telephoneRef.current;
    const cabinet = cabinetCodeRef.current;
    if (!code || !telephone || !cabinet) return;
    const isCurrent = () =>
      code === codeRef.current && telephone === telephoneRef.current && cabinet === cabinetCodeRef.current;

    try {
      const result = await patientsApi.verifyPatient(code, telephone, cabinet);
      if (!isCurrent()) return;
      setCheckResult(result);
      setLastRefresh(new Date());
      setCountdown(180);
    } catch (err) {
      if (isCurrent() && isAxiosError(err) && err.response?.status === 404) {
        clearSession(cabinet);
        setError(getApiErrorMessage(err, 'Dossier introuvable. Veuillez vérifier vos informations.'));
        setCheckResult(null);
      }
    }
  }, []);

  useEffect(() => {
    if (!cabinet_code) return;
    const saved = loadSession(cabinet_code);
    if (!saved) return;

    setCode(saved.code);
    setTelephone(saved.telephone);
    codeRef.current = saved.code;
    telephoneRef.current = saved.telephone;

    setAutoLoading(true);
    patientsApi.verifyPatient(saved.code, saved.telephone, cabinet_code)
      .then((result) => {
        setCheckResult(result);
        setLastRefresh(new Date());
        setCountdown(180);
      })
      .catch(() => {
        clearSession(cabinet_code);
        setCode('');
        setTelephone('');
      })
      .finally(() => setAutoLoading(false));
  }, [cabinet_code]);

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const result = await patientsApi.verifyPatient(code, telephone, cabinet_code!);
      setCheckResult(result);
      setLastRefresh(new Date());
      setCountdown(180);
      saveSession(cabinet_code!, code, telephone);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Dossier introuvable. Veuillez vérifier vos informations.'));
      setCheckResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    if (cabinet_code) clearSession(cabinet_code);
    codeRef.current = '';
    telephoneRef.current = '';
    setCheckResult(null);
    setCode('');
    setTelephone('');
    setError('');
    setLastRefresh(null);
  };

  const isTracking = checkResult !== null;
  useEffect(() => {
    if (!isTracking) return;
    const interval = setInterval(refreshPosition, 180000);
    const countdownInterval = setInterval(() => {
      setCountdown((c) => (c <= 1 ? 180 : c - 1));
    }, 1000);

    return () => {
      clearInterval(interval);
      clearInterval(countdownInterval);
    };
  }, [isTracking, refreshPosition]);

  if (!cabinet_code) {
    return (
      <div className="min-h-[100dvh] bg-stone-50 flex items-center justify-center px-4 font-sans">
        <div className="bg-white border border-stone-200 rounded-2xl shadow-sm p-8 max-w-sm w-full text-center">
          <div className="w-16 h-16 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-5">
            <AlertCircle className="w-8 h-8 text-stone-400" />
          </div>
          <h2 className="text-xl font-semibold text-stone-800 mb-2">Lien introuvable</h2>
          <p className="text-stone-500 text-sm leading-relaxed">
            Veuillez utiliser le lien ou le QR code fourni par le secrétariat médical pour accéder à votre suivi.
          </p>
        </div>
      </div>
    );
  }

  if (autoLoading) {
    return (
      <div className="min-h-[100dvh] bg-stone-50 flex items-center justify-center px-4 font-sans">
        <div className="flex flex-col items-center gap-4">
          <RefreshCw className="w-8 h-8 text-teal-600 animate-spin" />
          <p className="text-stone-500 font-medium text-sm">Chargement de votre dossier...</p>
        </div>
      </div>
    );
  }

  const getStatusMessage = () => {
    if (!checkResult) return null;
    const { statut, position } = checkResult;

    if (statut === 'en_consultation') {
      return { 
        icon: <CheckCircle2 className="w-12 h-12 text-teal-600" />, 
        bg: "bg-teal-50 border-teal-100",
        title: "C'est votre tour", 
        message: "Votre consultation est en cours. Rendez-vous en salle." 
      };
    }
    if (statut === 'termine') {
      return { 
        icon: <CheckCircle2 className="w-12 h-12 text-stone-400" />, 
        bg: "bg-stone-50 border-stone-200",
        title: "Consultation terminée", 
        message: "Merci de votre visite au cabinet aujourd'hui." 
      };
    }
    if (statut === 'annule') {
      return { 
        icon: <AlertCircle className="w-12 h-12 text-stone-500" />, 
        bg: "bg-stone-50 border-stone-200",
        title: "Rendez-vous annulé", 
        message: "Ce rendez-vous a été annulé par le secrétariat." 
      };
    }
    if (position === null) {
      return {
        icon: <AlertCircle className="w-12 h-12 text-stone-500" />,
        bg: "bg-stone-50 border-stone-200",
        title: "Position indisponible",
        message: "La position dans la file n'est pas disponible pour le moment.",
      };
    }
    if (position === 0) {
      return { 
        icon: <Users className="w-12 h-12 text-stone-800" />, 
        bg: "bg-white border-stone-200 shadow-sm",
        title: "Vous êtes le prochain", 
        message: "Le médecin va vous appeler d'un instant à l'autre." 
      };
    }
    return { 
      icon: <Clock className="w-12 h-12 text-stone-600" />, 
      bg: "bg-white border-stone-200 shadow-sm",
      title: "En attente", 
      message: `Encore ${position} personne${position > 1 ? 's' : ''} avant vous.` 
    };
  };

  const status = getStatusMessage();

  return (
    <div className="min-h-[100dvh] bg-stone-50 font-sans selection:bg-teal-100 selection:text-teal-900 pb-12 flex flex-col">
      <div className="container mx-auto px-4 py-8 md:py-12 max-w-md flex-1 flex flex-col">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-white border border-stone-200 rounded-xl mb-4 shadow-sm">
            <Smartphone className="w-6 h-6 text-stone-800" />
          </div>
          <h1 className="text-2xl font-bold text-stone-800 tracking-tight mb-1">Suivi Patient</h1>
          {checkResult?.cabinet ? (
            <p className="text-stone-500 font-medium flex items-center justify-center gap-1.5 text-sm">
              <MapPin className="w-3.5 h-3.5" />
              {checkResult.cabinet.nom_cabinet}
            </p>
          ) : (
            <p className="text-stone-500 text-sm">Consultez l'avancement de la file</p>
          )}
        </div>

        {!checkResult && (
          <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-6 mb-8 animate-in slide-in-from-bottom-4 duration-500">
            <form onSubmit={handleCheck} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">Code personnel (4 chiffres)</label>
                <input
                  type="text"
                  maxLength={4}
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  className="w-full px-4 py-3.5 text-center text-3xl font-medium tracking-[0.5em] text-stone-800 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-stone-900 focus:border-stone-900 focus:bg-white outline-none transition-all placeholder:text-stone-300"
                  placeholder="••••"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">Numéro de téléphone</label>
                <input
                  type="tel"
                  required
                  value={telephone}
                  onChange={(e) => setTelephone(e.target.value)}
                  className="w-full px-4 py-3.5 text-lg font-medium text-stone-800 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-stone-900 focus:border-stone-900 focus:bg-white outline-none transition-all placeholder:text-stone-400"
                  placeholder="06 00 00 00 00"
                />
              </div>
              {error && (
                <div className="p-3.5 bg-red-50 border border-red-100 rounded-xl text-red-700 text-sm flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <p>{error}</p>
                </div>
              )}
              <button
                type="submit"
                disabled={loading || code.length !== 4}
                className="w-full bg-stone-900 text-white py-4 rounded-xl font-medium transition-all shadow-sm hover:bg-stone-800 disabled:opacity-50 disabled:cursor-not-allowed text-lg mt-2"
              >
                {loading ? 'Recherche en cours...' : 'Accéder à mon dossier'}
              </button>
            </form>
          </div>
        )}

        {checkResult && status && (
          <div className="animate-in zoom-in-95 duration-500 flex-1 flex flex-col">
            <div className={`rounded-3xl border ${status.bg} p-8 mb-6 text-center transition-colors duration-500`}>
              <div className="flex justify-center mb-5">
                {status.icon}
              </div>
              <h2 className="text-2xl font-bold text-stone-800 mb-2 tracking-tight">{status.title}</h2>
              <p className="text-stone-600 leading-relaxed max-w-[250px] mx-auto">{status.message}</p>
            </div>

            {checkResult.statut === 'en_attente' && (
              <div className="bg-white border border-stone-200 rounded-3xl p-6 shadow-sm mb-6 space-y-6">
                <div className="grid grid-cols-2 gap-4 divide-x divide-stone-100">
                  <div className="text-center px-2">
                    <div className="text-4xl font-bold text-stone-800 tracking-tight">{checkResult.position ?? '—'}</div>
                    <div className="text-sm font-medium text-stone-500 mt-1">devant vous</div>
                  </div>
                  <div className="text-center px-2">
                    <div className="text-4xl font-bold text-stone-800 tracking-tight">
                      {checkResult.tempsAttente === null ? '—' : `~${checkResult.tempsAttente}`}
                    </div>
                    <div className="text-sm font-medium text-stone-500 mt-1">minutes estimées</div>
                  </div>
                </div>
                
                <div className="bg-stone-50 rounded-2xl p-4 flex gap-3 border border-stone-100 items-start">
                  <div className="text-stone-400 mt-0.5">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    Merci de rester à proximité de la salle d'attente. Le médecin vous appellera par votre nom.
                  </p>
                </div>
              </div>
            )}

            <div className="mt-auto pt-6">
              <div className="flex flex-col items-center gap-1.5 mb-6">
                <div className="flex items-center justify-center gap-2 text-xs font-medium text-stone-400 bg-stone-100/50 py-2 px-4 rounded-full w-fit border border-stone-200/50">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-teal-600" style={{ animationDuration: '3s' }} />
                  <span>Mise à jour auto dans {countdown}s</span>
                </div>
                {lastRefresh && (
                  <span className="text-[11px] text-stone-400">
                    Dernière mise à jour : {lastRefresh.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                )}
              </div>

              <button
                onClick={handleReset}
                className="w-full py-3.5 border border-stone-200 text-stone-600 bg-white rounded-xl font-medium hover:bg-stone-50 hover:text-stone-900 transition-all text-sm shadow-sm"
              >
                Vérifier un autre dossier
              </button>
            </div>
          </div>
        )}

        {!checkResult && (
          <div className="mt-auto pt-8 text-center text-stone-400 text-xs flex items-center justify-center gap-2">
            <Shield className="w-3 h-3" />
            <span>Service sécurisé • Espace Patient</span>
          </div>
        )}
      </div>
    </div>
  );
}
