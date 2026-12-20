import { useState } from 'react';
import { FolderKanban, Stethoscope, X } from 'lucide-react';
import { getApiErrorMessage } from '../../api/http';
import { adminApi, type MedecinWithStats } from '../../api/admin';

export default function EditModal({ medecin, onClose, onUpdated }: { medecin: MedecinWithStats; onClose: () => void; onUpdated: () => void }) {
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
