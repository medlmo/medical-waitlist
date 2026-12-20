import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { AlertCircle, Building2, CheckCircle2, FolderKanban, Info, LogOut, QrCode, Smartphone, Stethoscope, X } from 'lucide-react';
import { getApiErrorMessage } from '../api/http';
import { watchSession } from '../api/session';
import { authApi, staffApi, SessionChanged, type Medecin, type Patient, type Bilan, type DashboardData, type PatientStatus } from '../api/patients';
import CopyButton from './CopyButton';
import QRCodeModal from './QRCodeModal';
import { isAxiosError } from 'axios';
import AuthScreen from './medecin/AuthScreen';
import Activity from './medecin/Activity';
import ConfirmModal, { type ConfirmAction } from './medecin/ConfirmModal';
import PatientForm from './medecin/PatientForm';
import PatientQueue from './medecin/PatientQueue';

type Session = { account: Medecin; controller: AbortController };

export default function MedecinInterface() {
  const [session, setSession] = useState<Session | null>(null);
  const [busy, setBusy] = useState(true);
  const [warning, setWarning] = useState('');
  const current = useRef<Session | null>(null);
  const pending = useRef<AbortController | null>(null);
  const signingOut = useRef(false);

  const replace = useCallback((account?: Medecin) => {
    pending.current?.abort();
    current.current?.controller.abort();
    current.current = account ? { account, controller: new AbortController() } : null;
    setSession(current.current);
    setBusy(false);
    setWarning('');
  }, []);

  const check = useCallback(async (reset = false) => {
    if (signingOut.current) return;
    if (reset) {
      replace();
      setBusy(true);
    }
    pending.current?.abort();
    const request = new AbortController();
    pending.current = request;
    try {
      const next = await authApi.getMe(request.signal);
      if (request.signal.aborted) return;
      const old = current.current?.account;
      if (!old || old.id !== next.id || old.cabinet_code !== next.cabinet_code || old.role !== next.role) {
        replace(next);
      }
    } catch (error) {
      if (request.signal.aborted) return;
      replace();
      if (!isAxiosError(error) || error.response?.status !== 401) {
        setWarning('Session non vérifiée. Vérifiez votre connexion et reconnectez-vous.');
      }
    }
  }, [replace]);

  useEffect(() => {
    void check(true);
    const stop = watchSession('staff', () => { void check(true); });
    const resume = () => {
      if (current.current && !document.hidden) void check();
    };
    window.addEventListener('focus', resume);
    window.addEventListener('pageshow', resume);
    document.addEventListener('visibilitychange', resume);
    return () => {
      stop();
      pending.current?.abort();
      current.current?.controller.abort();
      window.removeEventListener('focus', resume);
      window.removeEventListener('pageshow', resume);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [check]);

  const logout = async () => {
    const old = current.current;
    if (!old) return;
    signingOut.current = true;
    replace();
    setBusy(true);
    try {
      await authApi.logout(old.account);
    } catch {
      setWarning('Déconnexion non confirmée. Fermez le navigateur sur un poste partagé.');
    } finally {
      signingOut.current = false;
      setBusy(false);
    }
  };

  const expired = useCallback(() => {
    replace();
    setWarning('La session a changé ou expiré. Reconnectez-vous.');
  }, [replace]);

  if (busy) return <p role="status" className="p-8 text-center">Vérification de la session…</p>;
  if (!session) return <>
    {warning && <p role="alert" className="p-3 bg-amber-100 text-center">{warning}</p>}
    <AuthScreen onAuth={replace} />
  </>;
  return <Dashboard key={session.account.id} session={session} onLogout={logout} onExpired={expired} />;
}

function Dashboard({ session, onLogout, onExpired }: {
  session: Session; onLogout: () => void; onExpired: () => void;
}) {
  const medecin = session.account;
  const signal = session.controller.signal;
  const patientsApi = useMemo(() => staffApi(medecin, signal), [medecin, signal]);
  const [data, setData] = useState<DashboardData>({
    enAttente: [], enConsultation: [], historique: [],
    stats: { en_attente: 0, en_consultation: 0, traites: 0, termines: 0 },
  });
  const [bilan, setBilan] = useState<Bilan | null>(null);
  const [showBilan, setShowBilan] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackType, setFeedbackType] = useState<'error' | 'success' | ''>('');
  const [confirmation, setConfirmation] = useState<ConfirmAction | null>(null);
  const [showQR, setShowQR] = useState(false);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showFeedback = useCallback((msg: string, type: 'success' | 'error') => {
    setFeedbackMessage(msg);
    setFeedbackType(type);
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    feedbackTimer.current = setTimeout(() => { setFeedbackMessage(''); setFeedbackType(''); }, 4000);
  }, []);

  const handleError = useCallback((error: unknown, message: string) => {
    if (signal.aborted) return;
    if (error instanceof SessionChanged || (isAxiosError(error) &&
        (error.response?.status === 401 || error.response?.data?.code === 'SESSION_CHANGED'))) {
      onExpired();
      return;
    }
    showFeedback(getApiErrorMessage(error, message), 'error');
  }, [signal, onExpired, showFeedback]);

  const loadData = useCallback(async () => {
    try {
      setData(await patientsApi.getDashboardData());
    } catch (error) {
      handleError(error, 'Impossible de charger les données.');
    }
  }, [handleError, patientsApi]);

  const loadBilan = useCallback(async () => {
    try {
      setBilan(await patientsApi.getBilan());
    } catch (error) {
      handleError(error, 'Impossible de charger le bilan.');
    }
  }, [handleError, patientsApi]);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 180000);
    return () => clearInterval(interval);
  }, [loadData]);

  useEffect(() => {
    if (!showBilan) return;
    loadBilan();
    const interval = setInterval(loadBilan, 180000);
    return () => clearInterval(interval);
  }, [showBilan, loadBilan]);

  useEffect(() => () => {
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
  }, []);

  const patientUrl = `${window.location.origin}/patient/${medecin.cabinet_code}`;
  const isAssistante = medecin.role === 'assistante';

  const refreshDashboard = () => {
    loadData();
    if (showBilan) loadBilan();
  };

  const updateQueue = async (operation: () => Promise<Patient>, success: string) => {
    try {
      await operation();
      showFeedback(success, 'success');
    } catch (error) {
      handleError(error, 'Impossible de mettre à jour la file.');
    }
    if (!signal.aborted) refreshDashboard();
  };

  const callNext = () => updateQueue(patientsApi.callNext, 'Patient appelé avec succès.');
  const changerStatut = (id: number, statut: PatientStatus) =>
    updateQueue(() => patientsApi.updateStatus(id, statut), 'Statut mis à jour.');

  const demanderConfirmation = (patient: Patient, statut: 'annule' | 'termine') => {
    setConfirmation({ patientId: patient.id, statut, patientName: `${patient.prenom} ${patient.nom}` });
  };

  const confirmerAction = async () => {
    if (!confirmation) return;
    setConfirmation(null);
    await changerStatut(confirmation.patientId, confirmation.statut);
  };

  return (
    <div className="min-h-[100dvh] bg-stone-50 font-sans pb-12 selection:bg-teal-100 selection:text-teal-900">
      {showQR && <QRCodeModal url={patientUrl} title={medecin.nom_cabinet} onClose={() => setShowQR(false)} />}
      {confirmation && <ConfirmModal action={confirmation} onConfirm={confirmerAction} onCancel={() => setConfirmation(null)} />}

      <header className="bg-white border-b border-stone-200 sticky top-0 z-30">
        <div className="container mx-auto px-4 max-w-6xl h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-teal-600 rounded-lg flex items-center justify-center shadow-sm">
              <Building2 className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="font-semibold text-stone-800 tracking-tight leading-none">{medecin.nom_cabinet}</h1>
              <div className="flex items-center gap-2 mt-0.5">
                <p className="text-stone-500 text-xs font-medium">{medecin.prenom} {medecin.nom}</p>
                {isAssistante ? (
                  <span className="text-[10px] px-1.5 py-0.5 bg-stone-100 border border-stone-200 text-stone-700 rounded-md font-medium flex items-center gap-1"><FolderKanban className="w-2.5 h-2.5" /> Assistante</span>
                ) : (
                  <span className="text-[10px] px-1.5 py-0.5 bg-teal-50 border border-teal-100/50 text-teal-700 rounded-md font-medium flex items-center gap-1"><Stethoscope className="w-2.5 h-2.5" /> Médecin</span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={onLogout} className="flex items-center gap-2 text-sm text-stone-600 hover:text-stone-900 transition-colors font-medium">
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Déconnexion</span>
            </button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Lien patient */}
        {medecin && (
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-4 mb-6 flex items-center gap-4">
            <div className="w-10 h-10 bg-teal-50 rounded-xl flex items-center justify-center shrink-0 border border-teal-100">
              <Smartphone className="w-5 h-5 text-teal-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-stone-500 font-medium mb-1 uppercase tracking-wider">Lien accès patients</p>
              <p className="text-sm font-mono text-stone-800 truncate">{patientUrl}</p>
            </div>
            <div className="flex items-center gap-1">
              <CopyButton text={patientUrl} />
              <button onClick={() => setShowQR(true)} title="Afficher le QR Code"
                className="p-2 rounded-lg hover:bg-stone-100 text-stone-400 hover:text-stone-700 transition-colors shrink-0 flex items-center gap-2">
                <QrCode className="w-4 h-4" />
                <span className="text-sm font-medium hidden sm:block pr-1">QR Code</span>
              </button>
            </div>
          </div>
        )}

        {/* Notifications (Toast-like) */}
        {feedbackMessage && (
          <div className={`mb-6 rounded-xl border p-4 text-sm flex items-start gap-3 shadow-sm animate-in slide-in-from-top-2 duration-300 ${feedbackType === 'error' ? 'border-red-200 bg-red-50 text-red-800' : 'border-teal-200 bg-teal-50 text-teal-800'}`}>
            {feedbackType === 'error' ? <AlertCircle className="w-5 h-5 shrink-0" /> : <CheckCircle2 className="w-5 h-5 shrink-0" />}
            <span className="flex-1 font-medium mt-0.5">{feedbackMessage}</span>
            <button onClick={() => setFeedbackMessage('')} className="opacity-60 hover:opacity-100 transition-opacity p-1 rounded-md hover:bg-black/5"><X className="w-4 h-4" /></button>
          </div>
        )}

        {/* Vue lecture seule pour médecin */}
        {!isAssistante && (
          <div className="bg-stone-100 border border-stone-200 rounded-2xl p-5 mb-6 flex items-start gap-4">
            <Info className="w-5 h-5 text-stone-500 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-medium text-stone-800 mb-1">Mode consultation</h3>
              <p className="text-sm text-stone-600 leading-relaxed">Vue en lecture seule. La gestion de la file d'attente (ajouts, appels) est réservée au secrétariat.</p>
            </div>
          </div>
        )}

        {isAssistante && (
          <PatientForm
            addPatient={patientsApi.addPatient}
            onCreated={() => {
              showFeedback('Patient ajouté avec succès.', 'success');
              if (!signal.aborted) refreshDashboard();
            }}
            onError={(error) => handleError(error, "Erreur lors de l’ajout du patient.")}
          />
        )}

        <Activity
          stats={data.stats}
          bilan={bilan}
          showBilan={showBilan}
          onToggle={() => setShowBilan((visible) => !visible)}
          loadBilan={loadBilan}
        />
        <PatientQueue
          data={data}
          isAssistante={isAssistante}
          callNext={callNext}
          changerStatut={changerStatut}
          demanderConfirmation={demanderConfirmation}
        />
      </main>
    </div>
  );
}
