import { useState, useEffect, useCallback, useRef } from 'react';
import { UserPlus, Phone, Calendar, CheckCircle2, Users, Clock, BarChart3, UserCheck, RefreshCw, AlertCircle, X, Lock, LogOut, Copy, Check, Building2, QrCode, Stethoscope, FolderKanban, Megaphone, Info, RotateCcw, Smartphone } from 'lucide-react';
import { getApiErrorMessage } from '../api/http';
import { authApi, patientsApi, type Patient, type Stats, type Bilan, type Medecin } from '../api/patients';
import QRCodeModal from './QRCodeModal';

type ConfirmAction = { patientId: number; statut: 'annule' | 'termine'; patientName: string };

function ConfirmModal({ action, onConfirm, onCancel }: { action: ConfirmAction; onConfirm: () => void; onCancel: () => void }) {
  const isAnnule = action.statut === 'annule';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl border border-stone-200 shadow-xl max-w-sm w-full animate-in zoom-in-95 duration-200 overflow-hidden">
        <div className="p-6 text-center">
          <div className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4 border ${isAnnule ? 'bg-red-50 border-red-100 text-red-600' : 'bg-teal-50 border-teal-100 text-teal-600'}`}>
            {isAnnule ? <AlertCircle className="w-7 h-7" /> : <CheckCircle2 className="w-7 h-7" />}
          </div>
          <h3 className="text-xl font-semibold text-stone-800 mb-2 tracking-tight">{isAnnule ? 'Annuler le rendez-vous' : 'Terminer la consultation'}</h3>
          <p className="text-stone-600 text-sm mb-6 leading-relaxed">
            {isAnnule ? <>Voulez-vous annuler le dossier de <strong>{action.patientName}</strong> ?</> : <>Marquer la consultation de <strong>{action.patientName}</strong> comme terminée ?</>}
          </p>
          <div className="flex gap-3">
            <button onClick={onCancel} className="flex-1 py-2.5 bg-white border border-stone-200 rounded-xl text-stone-700 font-medium hover:bg-stone-50 transition-all shadow-sm">Annuler</button>
            <button onClick={onConfirm} className={`flex-1 py-2.5 rounded-xl text-white font-medium transition-all shadow-sm ${isAnnule ? 'bg-red-600 hover:bg-red-700' : 'bg-teal-600 hover:bg-teal-700'}`}>Confirmer</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  };
  return (
    <button onClick={handleCopy} className="p-2 rounded-lg hover:bg-stone-100 text-stone-400 hover:text-stone-700 transition-colors shrink-0" title="Copier le lien">
      {copied ? <Check className="w-4 h-4 text-teal-600" /> : <Copy className="w-4 h-4" />}
    </button>
  );
}

function AuthScreen({ onAuth }: { onAuth: (medecin: Medecin) => void }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ email: '', password: '' });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { medecin } = await authApi.login(form.email, form.password);
      onAuth(medecin);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Email ou mot de passe incorrect.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-stone-50 flex items-center justify-center px-4 py-8 font-sans">
      <div className="bg-white rounded-2xl border border-stone-200 shadow-xl p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-stone-900 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-sm">
            <Lock className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-stone-800 tracking-tight">Espace Professionnel</h1>
          <p className="text-stone-500 mt-2 text-sm">Gestion de file d'attente</p>
        </div>
        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Email</label>
            <input type="email" required autoFocus value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-4 py-3 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all placeholder:text-stone-400" placeholder="contact@cabinet.fr" />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Mot de passe</label>
            <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full px-4 py-3 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all placeholder:text-stone-400" placeholder="••••••••" />
          </div>
          {error && <div className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3 flex items-center gap-2"><AlertCircle className="w-4 h-4 shrink-0" />{error}</div>}
          <button type="submit" disabled={loading}
            className="w-full bg-stone-900 hover:bg-stone-800 text-white py-3.5 rounded-xl font-medium transition-all shadow-sm disabled:opacity-50 mt-2">
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function MedecinInterface() {
  const [medecin, setMedecin] = useState<Medecin | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [formData, setFormData] = useState({ nom: '', prenom: '', age: '', telephone: '', motif: 'premier_contact' });
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [enAttente, setEnAttente] = useState<Patient[]>([]);
  const [enConsult, setEnConsult] = useState<Patient[]>([]);
  const [historique, setHistorique] = useState<Patient[]>([]);
  const [stats, setStats] = useState<Stats>({ en_attente: 0, en_consultation: 0, traites: 0, termines: 0 });
  const [bilan, setBilan] = useState<Bilan | null>(null);
  const [showBilan, setShowBilan] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackType, setFeedbackType] = useState<'error' | 'success' | ''>('');
  const [confirmation, setConfirmation] = useState<ConfirmAction | null>(null);
  const [showQR, setShowQR] = useState(false);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    authApi.getMe().then((m) => { setMedecin(m); setAuthenticated(true); }).catch(() => {});
  }, []);

  const showFeedback = useCallback((msg: string, type: 'success' | 'error') => {
    setFeedbackMessage(msg);
    setFeedbackType(type);
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    feedbackTimer.current = setTimeout(() => { setFeedbackMessage(''); setFeedbackType(''); }, 4000);
  }, []);

  const handleAuthError = useCallback(() => { authApi.logout().catch(() => {}); setAuthenticated(false); setMedecin(null); }, []);

  const loadData = useCallback(async () => {
    try {
      const data = await patientsApi.getDashboardData();
      setEnAttente(data.enAttente);
      setEnConsult(data.enConsultation);
      setHistorique(data.historique);
      setStats(data.stats);
    } catch (error) {
      if ((error as { response?: { status?: number } })?.response?.status === 401) { handleAuthError(); return; }
      showFeedback(getApiErrorMessage(error, 'Impossible de charger les données.'), 'error');
    }
  }, [showFeedback, handleAuthError]);

  const loadBilan = useCallback(async () => {
    try {
      const data = await patientsApi.getBilan();
      setBilan(data);
    } catch (error) {
      showFeedback(getApiErrorMessage(error, 'Impossible de charger le bilan.'), 'error');
    }
  }, [showFeedback]);

  useEffect(() => {
    if (!authenticated) return;
    loadData();
    const interval = setInterval(loadData, 180000);
    return () => clearInterval(interval);
  }, [loadData, authenticated]);

  useEffect(() => {
    if (!showBilan || !authenticated) return;
    loadBilan();
    const interval = setInterval(loadBilan, 180000);
    return () => clearInterval(interval);
  }, [showBilan, loadBilan, authenticated]);

  useEffect(() => { return () => { if (feedbackTimer.current) clearTimeout(feedbackTimer.current); }; }, []);

  if (!authenticated) {
    return <AuthScreen onAuth={(m) => { setMedecin(m); setAuthenticated(true); }} />;
  }

  const patientUrl = medecin ? `${window.location.origin}/patient/${medecin.cabinet_code}` : '';
  const isAssistante = medecin?.role === 'assistante';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const patient = await patientsApi.addPatient({ ...formData, age: parseInt(formData.age, 10) });
      setGeneratedCode(patient.code);
      setFormData({ nom: '', prenom: '', age: '', telephone: '', motif: 'premier_contact' });
      showFeedback('Patient ajouté avec succès.', 'success');
      loadData();
    } catch (error) {
      if ((error as { response?: { status?: number } })?.response?.status === 401) { handleAuthError(); return; }
      showFeedback(getApiErrorMessage(error, "Erreur lors de l'ajout du patient."), 'error');
    }
  };

  const callNext = async () => {
    try {
      await patientsApi.callNext();
      showFeedback('Patient appelé avec succès.', 'success');
      loadData();
    } catch (error) {
      if ((error as { response?: { status?: number } })?.response?.status === 401) { handleAuthError(); return; }
      showFeedback(getApiErrorMessage(error, "Erreur lors de l'appel du patient."), 'error');
    }
  };

  const changerStatut = async (id: number, statut: string) => {
    try {
      await patientsApi.updateStatus(id, statut);
      showFeedback('Statut mis à jour.', 'success');
      loadData();
      if (showBilan) loadBilan();
    } catch (error) {
      if ((error as { response?: { status?: number } })?.response?.status === 401) { handleAuthError(); return; }
      showFeedback(getApiErrorMessage(error, 'Erreur lors du changement de statut.'), 'error');
    }
  };

  const demanderConfirmation = (patient: Patient, statut: 'annule' | 'termine') => {
    setConfirmation({ patientId: patient.id, statut, patientName: `${patient.prenom} ${patient.nom}` });
  };

  const confirmerAction = async () => {
    if (!confirmation) return;
    setConfirmation(null);
    await changerStatut(confirmation.patientId, confirmation.statut);
  };

  const handleLogout = () => { authApi.logout().catch(() => {}); setAuthenticated(false); setMedecin(null); };

  const formatTime = (dateStr: string) => new Date(dateStr).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const getDureeConsultation = (heureAppel: string) => Math.floor((Date.now() - new Date(heureAppel).getTime()) / 60000);

  return (
    <div className="min-h-[100dvh] bg-stone-50 font-sans pb-12 selection:bg-teal-100 selection:text-teal-900">
      {showQR && medecin && <QRCodeModal url={patientUrl} title={medecin.nom_cabinet} onClose={() => setShowQR(false)} />}
      {confirmation && <ConfirmModal action={confirmation} onConfirm={confirmerAction} onCancel={() => setConfirmation(null)} />}

      <header className="bg-white border-b border-stone-200 sticky top-0 z-30">
        <div className="container mx-auto px-4 max-w-6xl h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-teal-600 rounded-lg flex items-center justify-center shadow-sm">
              <Building2 className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="font-semibold text-stone-800 tracking-tight leading-none">{medecin?.nom_cabinet}</h1>
              <div className="flex items-center gap-2 mt-0.5">
                <p className="text-stone-500 text-xs font-medium">{medecin?.prenom} {medecin?.nom}</p>
                {isAssistante ? (
                  <span className="text-[10px] px-1.5 py-0.5 bg-stone-100 border border-stone-200 text-stone-700 rounded-md font-medium flex items-center gap-1"><FolderKanban className="w-2.5 h-2.5" /> Assistante</span>
                ) : (
                  <span className="text-[10px] px-1.5 py-0.5 bg-teal-50 border border-teal-100/50 text-teal-700 rounded-md font-medium flex items-center gap-1"><Stethoscope className="w-2.5 h-2.5" /> Médecin</span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={handleLogout} className="flex items-center gap-2 text-sm text-stone-600 hover:text-stone-900 transition-colors font-medium">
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

        {/* Formulaire d'ajout — assistante uniquement */}
        {isAssistante && (
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6 lg:p-8 mb-8">
            <h2 className="text-lg font-semibold text-stone-800 mb-6 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-stone-400" />
              Nouveau Dossier Patient
            </h2>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-3">
                <label className="block text-sm font-medium text-stone-700 mb-1.5">Nom</label>
                <input type="text" required value={formData.nom} onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                  className="w-full px-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all placeholder:text-stone-400" placeholder="Dupont" />
              </div>
              <div className="lg:col-span-3">
                <label className="block text-sm font-medium text-stone-700 mb-1.5">Prénom</label>
                <input type="text" required value={formData.prenom} onChange={(e) => setFormData({ ...formData, prenom: e.target.value })}
                  className="w-full px-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all placeholder:text-stone-400" placeholder="Jean" />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-stone-700 mb-1.5">Âge</label>
                <input type="number" required min="0" max="120" value={formData.age} onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                  className="w-full px-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all placeholder:text-stone-400" placeholder="35" />
              </div>
              <div className="lg:col-span-4">
                <label className="block text-sm font-medium text-stone-700 mb-1.5">Téléphone mobile</label>
                <input type="tel" required value={formData.telephone} onChange={(e) => setFormData({ ...formData, telephone: e.target.value })}
                  className="w-full px-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all placeholder:text-stone-400" placeholder="06 00 00 00 00" />
              </div>
              <div className="lg:col-span-4">
                <label className="block text-sm font-medium text-stone-700 mb-1.5">Motif de visite</label>
                <select value={formData.motif} onChange={(e) => setFormData({ ...formData, motif: e.target.value })}
                  className="w-full px-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all bg-white text-stone-700">
                  <option value="premier_contact">Premier contact</option>
                  <option value="controle">Visite de contrôle</option>
                </select>
              </div>
              <div className="md:col-span-2 lg:col-span-8 flex items-end">
                <button type="submit" className="w-full bg-stone-900 text-white py-2.5 px-6 rounded-xl font-medium hover:bg-stone-800 transition-all shadow-sm flex items-center justify-center gap-2">
                  <UserPlus className="w-4 h-4" />
                  Générer le code d'accès
                </button>
              </div>
            </form>

            {generatedCode && (
              <div className="mt-8 p-6 bg-teal-50 border border-teal-100 rounded-2xl animate-in zoom-in-95 duration-300 text-center">
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm border border-teal-100/50">
                  <CheckCircle2 className="w-6 h-6 text-teal-600" />
                </div>
                <h3 className="text-lg font-semibold text-teal-900 mb-1">Dossier créé avec succès</h3>
                <p className="text-sm text-teal-700 mb-4">Communiquez ce code au patient pour son suivi :</p>
                <div className="inline-block bg-white border-2 border-teal-200 rounded-xl px-8 py-3 mb-4 shadow-sm">
                  <span className="text-4xl font-bold tracking-[0.2em] text-teal-800">{generatedCode}</span>
                </div>
                <button onClick={() => setGeneratedCode(null)} className="block mx-auto text-sm text-teal-700 hover:text-teal-900 font-medium px-4 py-2 hover:bg-teal-100/50 rounded-lg transition-colors">Fermer ce message</button>
              </div>
            )}
          </div>
        )}

        {/* Bouton Bilan */}
        <div className="mb-6 flex justify-end">
          <button onClick={() => setShowBilan((v) => !v)} className="inline-flex items-center gap-2 bg-white border border-stone-200 hover:bg-stone-50 text-stone-700 font-medium py-2.5 px-5 rounded-xl shadow-sm transition-all text-sm">
            <BarChart3 className="w-4 h-4" />
            {showBilan ? 'Masquer les statistiques' : 'Afficher les statistiques du jour'}
          </button>
        </div>

        {/* Bilan */}
        {showBilan && (
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6 mb-8 animate-in slide-in-from-top-4 duration-300">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-stone-100">
              <h2 className="text-lg font-semibold text-stone-800 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-stone-400" />
                Activité du {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              </h2>
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-stone-400 bg-stone-100 px-2.5 py-1 rounded-md">Auto-refresh 3m</span>
                <button onClick={loadBilan} className="p-1.5 text-stone-400 hover:text-stone-800 hover:bg-stone-100 rounded-lg transition-colors" title="Rafraîchir"><RefreshCw className="w-4 h-4" /></button>
              </div>
            </div>
            
            {bilan ? (
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                  <div className="bg-stone-50 border border-stone-100 rounded-xl p-4 flex flex-col items-center justify-center">
                    <span className="text-3xl font-bold text-stone-800">{bilan.total_patients}</span>
                    <span className="text-xs text-stone-500 font-medium mt-1 uppercase tracking-wider">Patients total</span>
                  </div>
                  <div className="bg-teal-50/50 border border-teal-100/50 rounded-xl p-4 flex flex-col items-center justify-center">
                    <span className="text-3xl font-bold text-teal-700">{bilan.termines}</span>
                    <span className="text-xs text-teal-600/80 font-medium mt-1 uppercase tracking-wider">Terminées</span>
                  </div>
                  <div className="bg-stone-50 border border-stone-100 rounded-xl p-4 flex flex-col items-center justify-center">
                    <span className="text-3xl font-bold text-stone-400">{bilan.annules}</span>
                    <span className="text-xs text-stone-500 font-medium mt-1 uppercase tracking-wider">Annulés</span>
                  </div>
                  <div className="bg-stone-50 border border-stone-100 rounded-xl p-4 flex flex-col items-center justify-center">
                    <span className="text-3xl font-bold text-stone-700">{bilan.premier_contact}</span>
                    <span className="flex items-center gap-1 text-xs text-stone-500 font-medium mt-1 uppercase tracking-wider"><UserCheck className="w-3 h-3" /> Nouveaux</span>
                  </div>
                  <div className="bg-stone-50 border border-stone-100 rounded-xl p-4 flex flex-col items-center justify-center">
                    <span className="text-3xl font-bold text-stone-700">{bilan.controle}</span>
                    <span className="flex items-center gap-1 text-xs text-stone-500 font-medium mt-1 uppercase tracking-wider"><RefreshCw className="w-3 h-3" /> Contrôles</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 bg-stone-50 border border-stone-100 rounded-xl p-4">
                  <Clock className="w-5 h-5 text-stone-400" />
                  <span className="text-stone-600 text-sm">Temps moyen par consultation :</span>
                  <span className="text-lg font-bold text-stone-800">{bilan.duree_moyenne_minutes !== null ? `${bilan.duree_moyenne_minutes} minutes` : 'Non calculé'}</span>
                </div>
              </div>
            ) : (
              <div className="text-center py-10 flex flex-col items-center gap-3">
                <RefreshCw className="w-5 h-5 text-stone-300 animate-spin" />
                <p className="text-stone-500 text-sm">Chargement des données...</p>
              </div>
            )}
          </div>
        )}

        {/* KPIs rapides */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-5 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-stone-500 mb-1">En salle d'attente</p>
              <p className="text-3xl font-bold text-stone-800">{stats.en_attente}</p>
            </div>
            <div className="w-12 h-12 bg-amber-50 rounded-full flex items-center justify-center"><Users className="w-6 h-6 text-amber-600" /></div>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-5 flex items-center justify-between border-l-4 border-l-teal-500">
            <div>
              <p className="text-sm font-medium text-stone-500 mb-1">En consultation</p>
              <p className="text-3xl font-bold text-teal-700">{stats.en_consultation}</p>
            </div>
            <div className="w-12 h-12 bg-teal-50 rounded-full flex items-center justify-center"><Stethoscope className="w-6 h-6 text-teal-600" /></div>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-5 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-stone-500 mb-1">Consultations terminées aujourd’hui</p>
              <p className="text-3xl font-bold text-stone-800">{stats.termines}</p>
            </div>
            <div className="w-12 h-12 bg-stone-100 rounded-full flex items-center justify-center"><CheckCircle2 className="w-6 h-6 text-stone-600" /></div>
          </div>
        </div>

        {/* Listes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Colonne Gauche : File d'attente */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-stone-800 flex items-center gap-2">
                <Users className="w-5 h-5 text-stone-400" />
                File d'attente <span className="text-sm font-normal text-stone-500 bg-stone-100 px-2 py-0.5 rounded-full ml-1">{enAttente.length}</span>
              </h3>
            </div>
            
            <div className="bg-white rounded-2xl border border-stone-200 shadow-sm flex flex-col overflow-hidden h-[600px]">
              <div className="p-4 border-b border-stone-100 bg-stone-50/50 shrink-0">
                {isAssistante ? (
                  <button onClick={callNext} disabled={enAttente.length === 0 || enConsult.length > 0}
                    className={`w-full py-3.5 rounded-xl font-medium transition-all flex items-center justify-center gap-2 shadow-sm ${enAttente.length === 0 || enConsult.length > 0 ? 'bg-stone-100 text-stone-400 border border-stone-200 cursor-not-allowed' : 'bg-stone-900 text-white hover:bg-stone-800'}`}>
                    {enConsult.length > 0 ? <><Stethoscope className="w-5 h-5" /> Consultation en cours</> : <><Megaphone className="w-5 h-5" /> Appeler le patient suivant</>}
                  </button>
                ) : (
                  <div className="text-sm text-stone-500 flex items-center gap-2 justify-center py-2">
                    <Info className="w-4 h-4" /> Mode visualisation
                  </div>
                )}
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-stone-50/30">
                {enAttente.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-stone-400 space-y-3">
                    <Users className="w-10 h-10 text-stone-200" />
                    <p className="text-sm">La salle d'attente est vide</p>
                  </div>
                ) : (
                  enAttente.map((patient, index) => (
                    <div key={patient.id} className="bg-white rounded-xl border border-stone-200 p-4 shadow-sm hover:border-stone-300 transition-colors relative overflow-hidden group">
                      {index === 0 && <div className="absolute top-0 left-0 w-1 h-full bg-teal-500"></div>}
                      <div className="flex justify-between items-start">
                        <div className="flex-1 min-w-0 pr-4">
                          <div className="flex items-center gap-3 mb-2">
                            <span className="font-semibold text-stone-800 text-base">{index + 1}. {patient.nom} {patient.prenom}</span>
                            <span className="text-xs font-mono px-2 py-0.5 bg-stone-100 text-stone-600 rounded border border-stone-200">{patient.code}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm text-stone-500">
                            <div className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" />{patient.age} ans</div>
                            <div className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" />{patient.telephone}</div>
                            <div className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />{formatTime(patient.heure_arrivee)}</div>
                            <div className="flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-stone-300"></span>
                              {patient.motif === 'premier_contact' ? 'Premier contact' : 'Contrôle'}
                            </div>
                          </div>
                        </div>
                        {isAssistante && (
                          <button onClick={() => demanderConfirmation(patient, 'annule')} className="p-2 text-stone-300 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Annuler ce dossier">
                            <X className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Colonne Droite : En consultation & Historique */}
          <div className="flex flex-col gap-6">
            
            {/* Box En Consultation */}
            <div className="flex flex-col gap-4">
              <h3 className="text-lg font-semibold text-stone-800 flex items-center gap-2">
                <Stethoscope className="w-5 h-5 text-teal-600" />
                En consultation
              </h3>
              
              <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-4">
                {enConsult.length === 0 ? (
                  <div className="py-6 text-center text-stone-400 text-sm flex flex-col items-center gap-2">
                    <Stethoscope className="w-6 h-6 text-stone-200" />
                    Le cabinet est libre
                  </div>
                ) : (
                  enConsult.map(patient => (
                    <div key={patient.id} className="bg-teal-50 border border-teal-100 rounded-xl p-4 relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-3 opacity-10">
                        <Stethoscope className="w-16 h-16" />
                      </div>
                      <div className="relative z-10 flex justify-between items-center">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold text-teal-900 text-lg">{patient.nom} {patient.prenom}</span>
                            <span className="text-xs font-mono px-2 py-0.5 bg-white text-teal-700 border border-teal-200 rounded">{patient.code}</span>
                          </div>
                          <div className="text-sm text-teal-700/80 flex items-center gap-3">
                            <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Depuis {getDureeConsultation(patient.heure_appel!)} min</span>
                            <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> {patient.telephone}</span>
                          </div>
                        </div>
                        {isAssistante && (
                          <button onClick={() => demanderConfirmation(patient, 'termine')}
                            className="bg-teal-600 hover:bg-teal-700 text-white p-3 rounded-xl shadow-sm transition-colors" title="Terminer la consultation">
                            <CheckCircle2 className="w-6 h-6" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Box Historique */}
            <div className="flex flex-col gap-4 flex-1">
              <h3 className="text-lg font-semibold text-stone-800 flex items-center gap-2">
                <Clock className="w-5 h-5 text-stone-400" />
                Derniers traités
              </h3>
              
              <div className="bg-white rounded-2xl border border-stone-200 shadow-sm flex-1 overflow-hidden flex flex-col min-h-[300px]">
                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-stone-50/30">
                  {historique.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-stone-400 text-sm">
                      Aucun historique pour aujourd'hui
                    </div>
                  ) : (
                    historique.map(patient => (
                      <div key={patient.id} className="bg-white border border-stone-100 rounded-xl p-3 flex justify-between items-center opacity-80 hover:opacity-100 transition-opacity">
                        <div>
                          <p className={`font-medium text-sm ${patient.statut === 'annule' ? 'text-stone-400 line-through' : 'text-stone-700'}`}>
                            {patient.nom} {patient.prenom}
                          </p>
                          <p className="text-xs text-stone-400 flex items-center gap-1 mt-0.5">
                            {patient.statut === 'annule' ? <AlertCircle className="w-3 h-3 text-red-400" /> : <CheckCircle2 className="w-3 h-3 text-teal-500" />}
                            {patient.statut === 'termine' ? `Terminé à ${formatTime(patient.heure_fin!)}` : 'Annulé'}
                          </p>
                        </div>
                        {isAssistante && (
                          <button onClick={() => changerStatut(patient.id, 'en_attente')} className="p-1.5 text-stone-400 hover:text-stone-800 hover:bg-stone-100 rounded-md transition-colors" title="Remettre en file d'attente">
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}
