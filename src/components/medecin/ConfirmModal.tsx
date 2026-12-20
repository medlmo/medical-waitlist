import { AlertCircle, CheckCircle2 } from 'lucide-react';

export type ConfirmAction = { patientId: number; statut: 'annule' | 'termine'; patientName: string };

export default function ConfirmModal({ action, onConfirm, onCancel }: { action: ConfirmAction; onConfirm: () => void; onCancel: () => void }) {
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
