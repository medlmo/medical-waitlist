import { useState } from 'react';
import { Check, Eye, EyeOff, X } from 'lucide-react';
import { getApiErrorMessage } from '../../api/http';
import { adminApi, type MedecinWithStats } from '../../api/admin';

export default function ResetPasswordModal({ medecin, onClose }: { medecin: MedecinWithStats; onClose: () => void }) {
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
