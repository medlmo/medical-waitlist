import { useState, useEffect, useCallback } from 'react';
import { FolderKanban, KeyRound, LogOut, Pencil, Plus, QrCode, RefreshCw, Shield, Stethoscope, Trash2, Users } from 'lucide-react';
import { adminApi, type MedecinWithStats } from '../api/admin';
import { watchSession } from '../api/session';
import CopyButton from './CopyButton';
import QRCodeModal from './QRCodeModal';
import CreateModal from './admin/CreateModal';
import ResetPasswordModal from './admin/ResetPasswordModal';
import DeleteConfirmModal from './admin/DeleteConfirmModal';
import EditModal from './admin/EditModal';
import AdminLogin from './admin/AdminLogin';

export default function AdminInterface() {
  const [generation, setGeneration] = useState(0);
  useEffect(() => watchSession('admin', () => setGeneration(n => n + 1)), []);
  return <AdminSession key={generation} />;
}

function AdminSession() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [warning, setWarning] = useState('');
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
      .catch(() => {})
      .finally(() => setChecking(false));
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

  const handleLogout = async () => {
    setChecking(true);
    setAuthenticated(false);
    setMedecins([]);
    try {
      await adminApi.logout();
    } catch {
      setWarning('Déconnexion non confirmée. Fermez le navigateur sur un poste partagé.');
    } finally {
      setChecking(false);
    }
  };

  if (checking) return <p role="status" className="p-8 text-center">Vérification de la session…</p>;
  if (!authenticated) return <>
    {warning && <p role="alert" className="p-3 bg-amber-100 text-center">{warning}</p>}
    <AdminLogin onAuth={() => { setWarning(''); setAuthenticated(true); }} />
  </>;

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
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => setQrTarget(m)} className="p-2.5 text-teal-700 bg-teal-50 hover:text-teal-900 hover:bg-teal-100 border border-teal-200 rounded-lg transition-all shadow-sm hover:shadow" title="QR Code Patient" aria-label="QR Code Patient">
                            <QrCode className="w-4 h-4" />
                          </button>
                          <button onClick={() => setEditTarget(m)} className="p-2.5 text-stone-700 bg-stone-50 hover:text-stone-950 hover:bg-white border border-stone-200 rounded-lg transition-all shadow-sm hover:shadow" title="Modifier" aria-label="Modifier">
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button onClick={() => setResetTarget(m)} className="p-2.5 text-amber-700 bg-amber-50 hover:text-amber-900 hover:bg-amber-100 border border-amber-200 rounded-lg transition-all shadow-sm hover:shadow" title="Nouveau mot de passe" aria-label="Nouveau mot de passe">
                            <KeyRound className="w-4 h-4" />
                          </button>
                          <button onClick={() => setDeleteTarget(m)} className="p-2.5 text-red-700 bg-red-50 hover:text-red-900 hover:bg-red-100 border border-red-200 rounded-lg transition-all shadow-sm hover:shadow" title="Supprimer" aria-label="Supprimer">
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
