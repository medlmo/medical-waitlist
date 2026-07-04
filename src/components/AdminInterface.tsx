import { useState, useEffect, useCallback } from 'react';
import { Shield, Plus, Trash2, LogOut, RefreshCw, Users, X, Check, Eye, EyeOff, Copy, Stethoscope, FolderKanban, AlertTriangle, QrCode } from 'lucide-react';
import { adminApi, type MedecinWithStats } from '../api/admin';
import { getApiErrorMessage } from '../api/http';
import QRCodeModal from './QRCodeModal';

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
      className="p-1.5 rounded-md hover:bg-stone-100 text-stone-400 transition-colors" title="Copier">
      {copied ? <Check className="w-4 h-4 text-teal-600" /> : <Copy className="w-4 h-4" />}
    </button>
  );
}

function CreateModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [role, setRole] = useState<'medecin' | 'assistante'>('medecin');
  const [form, setForm] = useState({ email: '', password: '', nom: '', prenom: '', nom_cabinet: '', cabinet_code: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cabinets, setCabinets] = useState<{ cabinet_code: string; nom_cabinet: string }[]>([]);

  useEffect(() => {
    adminApi.getCabinets().then(setCabinets).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await adminApi.createMedecin({ ...form, role });
      onCreated();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Erreur lors de la création du compte.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm px-4 p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl border border-stone-200 shadow-xl w-full max-w-md animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-5 border-b border-stone-100 shrink-0">
          <h3 className="text-lg font-semibold text-stone-800">Nouveau compte</h3>
          <button onClick={onClose} className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-xl transition-colors"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-6 overflow-y-auto">
          {/* Sélecteur de rôle */}
          <div className="flex rounded-xl bg-stone-100/70 p-1 mb-6 border border-stone-200/50">
            <button type="button" onClick={() => setRole('medecin')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${role === 'medecin' ? 'bg-white shadow-sm border border-stone-200 text-teal-700' : 'text-stone-500 hover:text-stone-700'}`}>
              <Stethoscope className="w-4 h-4" /> Médecin
            </button>
            <button type="button" onClick={() => setRole('assistante')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${role === 'assistante' ? 'bg-white shadow-sm border border-stone-200 text-stone-800' : 'text-stone-500 hover:text-stone-700'}`}>
              <FolderKanban className="w-4 h-4" /> Assistante
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">Prénom</label>
                <input required value={form.prenom} onChange={e => setForm({ ...form, prenom: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all placeholder:text-stone-400" placeholder="Marie" />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">Nom</label>
                <input required value={form.nom} onChange={e => setForm({ ...form, nom: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all placeholder:text-stone-400" placeholder="Martin" />
              </div>
            </div>

            {role === 'medecin' ? (
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">Nom du cabinet</label>
                <input required value={form.nom_cabinet} onChange={e => setForm({ ...form, nom_cabinet: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all placeholder:text-stone-400" placeholder="Cabinet Médical du Centre" />
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">Cabinet rattaché</label>
                {cabinets.length > 0 ? (
                  <select required value={form.cabinet_code} onChange={e => setForm({ ...form, cabinet_code: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all bg-white">
                    <option value="">— Sélectionner un cabinet —</option>
                    {cabinets.map(c => (
                      <option key={c.cabinet_code} value={c.cabinet_code}>{c.nom_cabinet} ({c.cabinet_code})</option>
                    ))}
                  </select>
                ) : (
                  <div className="px-4 py-3 border border-amber-200 bg-amber-50 rounded-xl text-sm text-amber-700 flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 shrink-0" />
                    <p>Aucun cabinet médecin disponible. Créez d'abord un compte médecin.</p>
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Email</label>
              <input type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all placeholder:text-stone-400" placeholder={role === 'medecin' ? 'medecin@cabinet.fr' : 'assistante@cabinet.fr'} />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Mot de passe provisoire</label>
              <div className="relative">
                <input type={showPwd ? 'text' : 'password'} required minLength={6} value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  className="w-full px-3.5 py-2.5 pr-10 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all placeholder:text-stone-400" placeholder="6 caractères minimum" />
                <button type="button" onClick={() => setShowPwd(v => !v)} className="absolute right-3 top-2.5 text-stone-400 hover:text-stone-600 p-1 rounded-md transition-colors">
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            {error && <div className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3 flex items-center gap-2"><AlertTriangle className="w-4 h-4" />{error}</div>}
            <div className="flex gap-3 pt-4 border-t border-stone-100 mt-6">
              <button type="button" onClick={onClose} className="flex-1 py-2.5 border border-stone-200 bg-white rounded-xl text-stone-700 font-medium hover:bg-stone-50 hover:border-stone-300 transition-all shadow-sm">Annuler</button>
              <button type="submit" disabled={loading || (role === 'assistante' && cabinets.length === 0)}
                className="flex-1 py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl font-medium transition-all shadow-sm disabled:opacity-50">
                {loading ? 'Création...' : 'Créer le compte'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function ResetPasswordModal({ medecin, onClose }: { medecin: MedecinWithStats; onClose: () => void }) {
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await adminApi.resetPassword(medecin.id, password);
      setSuccess(true);
      setTimeout(onClose, 1500);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Erreur lors de la réinitialisation.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm px-4 p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl border border-stone-200 shadow-xl w-full max-w-sm animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-5 border-b border-stone-100">
          <h3 className="text-lg font-semibold text-stone-800">Nouveau mot de passe</h3>
          <button onClick={onClose} className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-xl transition-colors"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-6">
          <p className="text-sm text-stone-600 mb-5">Définir un nouveau mot de passe pour <strong>{medecin.prenom} {medecin.nom}</strong>.</p>
          {success ? (
            <div className="flex items-center gap-3 text-teal-700 bg-teal-50 border border-teal-100 rounded-xl p-4">
              <Check className="w-5 h-5" /> Mot de passe mis à jour
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <input type={showPwd ? 'text' : 'password'} required minLength={6} value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-10 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all" placeholder="Nouveau mot de passe" />
                <button type="button" onClick={() => setShowPwd(v => !v)} className="absolute right-3 top-2.5 text-stone-400 hover:text-stone-600 p-1 rounded-md transition-colors">
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {error && <div className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3">{error}</div>}
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={onClose} className="flex-1 py-2.5 border border-stone-200 bg-white rounded-xl text-stone-700 font-medium hover:bg-stone-50 transition-all text-sm shadow-sm">Annuler</button>
                <button type="submit" disabled={loading || !password} className="flex-1 py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl font-medium text-sm transition-all shadow-sm disabled:opacity-50">
                  {loading ? '...' : 'Confirmer'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function DeleteConfirmModal({ medecin, onClose, onDeleted }: { medecin: MedecinWithStats; onClose: () => void; onDeleted: () => void }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleDelete = async () => {
    setLoading(true);
    try {
      await adminApi.deleteMedecin(medecin.id);
      onDeleted();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Erreur lors de la suppression.'));
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm px-4 p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl border border-stone-200 shadow-xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-6 text-center">
          <div className="w-14 h-14 bg-red-50 border border-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Trash2 className="w-7 h-7 text-red-600" />
          </div>
          <h3 className="text-xl font-semibold text-stone-800 mb-2">Supprimer le compte</h3>
          <p className="text-stone-600 text-sm mb-5 leading-relaxed">
            Êtes-vous sûr de vouloir supprimer le compte de <strong>{medecin.prenom} {medecin.nom}</strong> ?
          </p>
          <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-100 flex gap-2 text-left mb-6">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <p>Cette action supprimera également tous les patients associés à ce compte. Elle est irréversible.</p>
          </div>
          {error && <div className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3 mb-4">{error}</div>}
          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 py-2.5 border border-stone-200 bg-white rounded-xl text-stone-700 font-medium hover:bg-stone-50 transition-all shadow-sm">Annuler</button>
            <button onClick={handleDelete} disabled={loading} className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-medium transition-all shadow-sm disabled:opacity-50">
              {loading ? 'Suppression...' : 'Supprimer'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function EditModal({ medecin, onClose, onUpdated }: { medecin: MedecinWithStats; onClose: () => void; onUpdated: () => void }) {
  const [form, setForm] = useState({
    prenom: medecin.prenom,
    nom: medecin.nom,
    email: medecin.email,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await adminApi.updateMedecin(medecin.id, form);
      onUpdated();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Erreur lors de la modification.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm px-4 p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl border border-stone-200 shadow-xl w-full max-w-md animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-5 border-b border-stone-100">
          <h3 className="text-lg font-semibold text-stone-800">Modifier le compte</h3>
          <button onClick={onClose} className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-xl transition-colors"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-6">
          <div className="flex items-center gap-2 mb-6">
            {medecin.role === 'medecin' ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-teal-50 text-teal-700 rounded-md text-xs font-medium border border-teal-100/50"><Stethoscope className="w-3 h-3" /> Médecin</span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-stone-100 text-stone-700 rounded-md text-xs font-medium border border-stone-200"><FolderKanban className="w-3 h-3" /> Assistante</span>
            )}
            <span className="font-mono bg-stone-50 border border-stone-200 px-2 py-1 rounded-md text-stone-500 text-xs">{medecin.cabinet_code}</span>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">Prénom</label>
                <input required value={form.prenom} onChange={e => setForm({ ...form, prenom: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">Nom</label>
                <input required value={form.nom} onChange={e => setForm({ ...form, nom: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Email</label>
              <input type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all" />
            </div>
            {error && <div className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3">{error}</div>}
            <div className="flex gap-3 pt-4 border-t border-stone-100 mt-6">
              <button type="button" onClick={onClose} className="flex-1 py-2.5 border border-stone-200 bg-white rounded-xl text-stone-700 font-medium hover:bg-stone-50 transition-all shadow-sm">Annuler</button>
              <button type="submit" disabled={loading} className="flex-1 py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl font-medium transition-all shadow-sm disabled:opacity-50">
                {loading ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function AdminLogin({ onAuth }: { onAuth: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await adminApi.login(email, password);
      onAuth();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Identifiants incorrects.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-stone-50 flex items-center justify-center px-4 font-sans">
      <div className="bg-white rounded-2xl border border-stone-200 shadow-xl w-full max-w-md p-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-stone-900 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-sm">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-stone-800 tracking-tight">Espace Administrateur</h1>
          <p className="text-stone-500 mt-2">Gestion technique du système</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Email</label>
            <input type="email" required autoFocus value={email} onChange={e => setEmail(e.target.value)}
              className="w-full px-4 py-3 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all placeholder:text-stone-400" placeholder="admin@medical.fr" />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Mot de passe</label>
            <input type="password" required value={password} onChange={e => setPassword(e.target.value)}
              className="w-full px-4 py-3 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all placeholder:text-stone-400" placeholder="••••••••" />
          </div>
          {error && <div className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3 flex items-center gap-2"><AlertTriangle className="w-4 h-4" />{error}</div>}
          <button type="submit" disabled={loading}
            className="w-full bg-stone-900 hover:bg-stone-800 text-white py-3.5 rounded-xl font-medium transition-all shadow-sm disabled:opacity-50 mt-2">
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function AdminInterface() {
  const [authenticated, setAuthenticated] = useState(false);
  const [medecins, setMedecins] = useState<MedecinWithStats[]>([]);
  const [loading, setLoading] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [resetTarget, setResetTarget] = useState<MedecinWithStats | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MedecinWithStats | null>(null);
  const [editTarget, setEditTarget] = useState<MedecinWithStats | null>(null);
  const [qrTarget, setQrTarget] = useState<MedecinWithStats | null>(null);

  useEffect(() => {
    adminApi.listMedecins()
      .then(list => { setMedecins(list); setAuthenticated(true); })
      .catch(() => {});
  }, []);

  const loadMedecins = useCallback(async () => {
    setLoading(true);
    try {
      const list = await adminApi.listMedecins();
      setMedecins(list);
    } catch {
      setAuthenticated(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authenticated) loadMedecins();
  }, [authenticated, loadMedecins]);

  const handleLogout = () => { adminApi.logout().catch(() => {}); setAuthenticated(false); setMedecins([]); };

  if (!authenticated) return <AdminLogin onAuth={() => setAuthenticated(true)} />;

  const patientUrl = (code: string) => `${window.location.origin}/patient/${code}`;

  return (
    <div className="min-h-[100dvh] bg-stone-50 font-sans pb-12 selection:bg-teal-100 selection:text-teal-900">
      {showCreate && <CreateModal onClose={() => setShowCreate(false)} onCreated={loadMedecins} />}
      {resetTarget && <ResetPasswordModal medecin={resetTarget} onClose={() => setResetTarget(null)} />}
      {deleteTarget && <DeleteConfirmModal medecin={deleteTarget} onClose={() => setDeleteTarget(null)} onDeleted={loadMedecins} />}
      {editTarget && <EditModal medecin={editTarget} onClose={() => setEditTarget(null)} onUpdated={loadMedecins} />}
      {qrTarget && <QRCodeModal url={patientUrl(qrTarget.cabinet_code)} title={qrTarget.nom_cabinet} onClose={() => setQrTarget(null)} />}

      <header className="bg-white border-b border-stone-200 sticky top-0 z-30">
        <div className="container mx-auto px-4 max-w-6xl h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-stone-900 rounded-lg flex items-center justify-center shadow-sm">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <h1 className="font-semibold text-stone-800 tracking-tight">Administration</h1>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={loadMedecins} disabled={loading} className="p-2 rounded-lg text-stone-500 hover:text-stone-800 hover:bg-stone-100 transition-colors" title="Rafraîchir">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-teal-600' : ''}`} />
            </button>
            <div className="w-px h-5 bg-stone-200 mx-1 hidden sm:block"></div>
            <button onClick={handleLogout} className="flex items-center gap-2 text-sm text-stone-600 hover:text-stone-900 transition-colors font-medium">
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Déconnexion</span>
            </button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 max-w-6xl pt-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-stone-500 mb-1">Total Comptes</p>
              <p className="text-2xl font-bold text-stone-800">{medecins.length}</p>
            </div>
            <div className="w-10 h-10 bg-stone-100 rounded-xl flex items-center justify-center"><Users className="w-5 h-5 text-stone-600" /></div>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-stone-500 mb-1">Médecins</p>
              <p className="text-2xl font-bold text-stone-800">{medecins.filter(m => m.role === 'medecin').length}</p>
            </div>
            <div className="w-10 h-10 bg-teal-50 rounded-xl flex items-center justify-center"><Stethoscope className="w-5 h-5 text-teal-600" /></div>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-stone-500 mb-1">Assistantes</p>
              <p className="text-2xl font-bold text-stone-800">{medecins.filter(m => m.role === 'assistante').length}</p>
            </div>
            <div className="w-10 h-10 bg-stone-100 rounded-xl flex items-center justify-center"><FolderKanban className="w-5 h-5 text-stone-600" /></div>
          </div>
        </div>

        <div className="flex justify-between items-center mb-5">
          <h2 className="text-lg font-semibold text-stone-800 tracking-tight">Comptes Utilisateurs</h2>
          <button onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 bg-stone-900 hover:bg-stone-800 text-white font-medium py-2 px-4 rounded-xl transition-all shadow-sm text-sm">
            <Plus className="w-4 h-4" />
            Nouveau compte
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          {loading && medecins.length === 0 ? (
            <div className="text-center py-16 text-stone-400 flex flex-col items-center gap-3">
              <RefreshCw className="w-6 h-6 animate-spin text-stone-300" />
              <p className="text-sm">Chargement des données...</p>
            </div>
          ) : medecins.length === 0 ? (
            <div className="text-center py-20 px-4">
              <div className="w-16 h-16 bg-stone-50 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-stone-100">
                <Users className="w-8 h-8 text-stone-300" />
              </div>
              <p className="text-stone-500 mb-4">Aucun compte utilisateur enregistré.</p>
              <button onClick={() => setShowCreate(true)} className="text-stone-900 font-medium text-sm border border-stone-200 bg-white px-4 py-2 rounded-xl shadow-sm hover:bg-stone-50 transition-colors">
                Créer le premier compte
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-stone-50 border-b border-stone-200 text-xs uppercase tracking-wider text-stone-500 font-semibold">
                    <th className="px-6 py-4">Utilisateur</th>
                    <th className="px-6 py-4">Cabinet & Rôle</th>
                    <th className="px-6 py-4">Activité</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {medecins.map((m) => (
                    <tr key={m.id} className="hover:bg-stone-50/50 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="font-medium text-stone-800">{m.prenom} {m.nom}</div>
                        <div className="text-xs text-stone-500">{m.email}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-stone-700 text-sm mb-1">{m.nom_cabinet}</div>
                        <div className="flex items-center gap-2">
                          {m.role === 'medecin' ? (
                            <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md font-medium bg-teal-50 text-teal-700 border border-teal-100/50"><Stethoscope className="w-3 h-3" /> Médecin</span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md font-medium bg-stone-100 text-stone-600 border border-stone-200"><FolderKanban className="w-3 h-3" /> Assistante</span>
                          )}
                          <div className="flex items-center gap-1 bg-stone-50 border border-stone-200 px-1.5 py-0.5 rounded text-[10px] font-mono text-stone-500">
                            {m.cabinet_code}
                            <CopyButton text={patientUrl(m.cabinet_code)} />
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <div className="text-stone-600">Aujourd'hui: <span className="font-semibold text-stone-800">{m.patients_today}</span></div>
                        <div className="text-stone-500 text-xs mt-0.5">En attente: {m.en_attente} · En consultation: {m.en_consultation}</div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {m.role === 'medecin' && (
                            <button onClick={() => setQrTarget(m)} className="p-2 text-stone-400 hover:text-stone-800 hover:bg-white border border-transparent hover:border-stone-200 rounded-lg transition-all shadow-sm hover:shadow" title="QR Code Patient">
                              <QrCode className="w-4 h-4" />
                            </button>
                          )}
                          <button onClick={() => setEditTarget(m)} className="p-2 text-stone-400 hover:text-stone-800 hover:bg-white border border-transparent hover:border-stone-200 rounded-lg transition-all shadow-sm hover:shadow" title="Modifier">
                            <span className="text-xs font-medium px-1">Editer</span>
                          </button>
                          <button onClick={() => setResetTarget(m)} className="p-2 text-stone-400 hover:text-stone-800 hover:bg-white border border-transparent hover:border-stone-200 rounded-lg transition-all shadow-sm hover:shadow" title="Nouveau mot de passe">
                            <span className="text-xs font-medium px-1">MDP</span>
                          </button>
                          <button onClick={() => setDeleteTarget(m)} className="p-2 text-stone-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100 rounded-lg transition-all shadow-sm hover:shadow" title="Supprimer">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
