import { useState } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { getApiErrorMessage } from '../../api/http';
import { adminApi, type MedecinWithStats } from '../../api/admin';

export default function DeleteConfirmModal({ medecin, onClose, onDeleted }: { medecin: MedecinWithStats; onClose: () => void; onDeleted: () => void }) {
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
            <p>La suppression du compte est irréversible. Les dossiers patients restent rattachés au cabinet jusqu’à la purge prévue.</p>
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
