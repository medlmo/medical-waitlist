import { AlertCircle, Calendar, CheckCircle2, Clock, Info, Megaphone, Phone, RotateCcw, Stethoscope, Users, X } from 'lucide-react';
import { type Patient, type DashboardData, type PatientStatus } from '../../api/patients';

type PatientQueueProps = {
  data: DashboardData;
  isAssistante: boolean;
  callNext: () => void;
  changerStatut: (id: number, statut: PatientStatus) => void;
  demanderConfirmation: (patient: Patient, statut: 'annule' | 'termine') => void;
};

export default function PatientQueue({
  data, isAssistante, callNext, changerStatut, demanderConfirmation,
}: PatientQueueProps) {
  const { enAttente, enConsultation: enConsult, historique } = data;
  const formatTime = (dateStr: string) => new Date(dateStr).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const getDureeConsultation = (heureAppel: string) => Math.floor((Date.now() - new Date(heureAppel).getTime()) / 60000);

  return (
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
  );
}
