import { BarChart3, CheckCircle2, Clock, RefreshCw, Stethoscope, UserCheck, Users } from 'lucide-react';
import { type Stats, type Bilan } from '../../api/patients';

type ActivityProps = {
  stats: Stats;
  bilan: Bilan | null;
  showBilan: boolean;
  onToggle: () => void;
  loadBilan: () => void;
};

export default function Activity({ stats, bilan, showBilan, onToggle, loadBilan }: ActivityProps) {
  return (
    <>
      <div className="mb-6 flex justify-end">
        <button onClick={onToggle} className="inline-flex items-center gap-2 bg-white border border-stone-200 hover:bg-stone-50 text-stone-700 font-medium py-2.5 px-5 rounded-xl shadow-sm transition-all text-sm">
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
    </>
  );
}
