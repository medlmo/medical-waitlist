import { useState, useEffect } from 'react';
import { AlertTriangle, Eye, EyeOff, FolderKanban, Stethoscope, X } from 'lucide-react';
import { getApiErrorMessage } from '../../api/http';
import { adminApi, type Cabinet } from '../../api/admin';

export default function CreateModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [role, setRole] = useState<'medecin' | 'assistante'>('medecin');
  const [form, setForm] = useState({ email: '', password: '', nom: '', prenom: '', nom_cabinet: '', cabinet_code: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cabinets, setCabinets] = useState<Cabinet[]>([]);

  useEffect(() => {
    adminApi.getCabinets().then(setCabinets).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { nom_cabinet, cabinet_code, ...identity } = form;
      await adminApi.createMedecin(role === 'assistante'
        ? { ...identity, role, cabinet_code }
        : { ...identity, role, nom_cabinet });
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
