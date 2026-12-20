import { AlertCircle, CheckCircle2, Clock, MapPin, RefreshCw, Users } from 'lucide-react';
import type { VerificationResult } from '../../api/patients';

type PatientStatusViewProps = {
  result: VerificationResult;
  error: string;
  loading: boolean;
  limited: boolean;
  countdown: number;
  lastRefresh: Date | null;
  onRetry: () => void;
  onReset: () => void;
};

function statusMessage(result: VerificationResult) {
  const { statut, position } = result;

  if (statut === 'en_consultation') {
    return {
      icon: <CheckCircle2 className="w-12 h-12 text-teal-600" />,
      bg: 'bg-teal-50 border-teal-100',
      title: "C'est votre tour",
      message: 'Votre consultation est en cours. Rendez-vous en salle.',
    };
  }
  if (statut === 'termine') {
    return {
      icon: <CheckCircle2 className="w-12 h-12 text-stone-400" />,
      bg: 'bg-stone-50 border-stone-200',
      title: 'Consultation terminée',
      message: 'Merci de votre visite au cabinet aujourd’hui.',
    };
  }
  if (statut === 'annule') {
    return {
      icon: <AlertCircle className="w-12 h-12 text-stone-500" />,
      bg: 'bg-stone-50 border-stone-200',
      title: 'Rendez-vous annulé',
      message: 'Ce rendez-vous a été annulé par le secrétariat.',
    };
  }
  if (position === null) {
    return {
      icon: <AlertCircle className="w-12 h-12 text-stone-500" />,
      bg: 'bg-stone-50 border-stone-200',
      title: 'Position indisponible',
      message: "La position dans la file n'est pas disponible pour le moment.",
    };
  }
  if (position === 0) {
    return {
      icon: <Users className="w-12 h-12 text-stone-800" />,
      bg: 'bg-white border-stone-200 shadow-sm',
      title: 'Vous êtes le prochain',
      message: 'Vous êtes en tête de file. Attendez l’appel du secrétariat.',
    };
  }
  return {
    icon: <Clock className="w-12 h-12 text-stone-600" />,
    bg: 'bg-white border-stone-200 shadow-sm',
    title: 'En attente',
    message: `Encore ${position} personne${position > 1 ? 's' : ''} avant vous.`,
  };
}

export default function PatientStatusView({
  result,
  error,
  loading,
  limited,
  countdown,
  lastRefresh,
  onRetry,
  onReset,
}: PatientStatusViewProps) {
  const status = statusMessage(result);

  return (
    <div className="animate-in zoom-in-95 duration-500 flex-1 flex flex-col">
      {error && (
        <div role="alert" className="mb-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 p-4">
          <strong>Statut non actualisé</strong>
          <p>{error} La dernière position peut avoir changé.</p>
          {!limited && (
            <button type="button" disabled={loading} onClick={onRetry} className="mt-2 underline font-semibold">
              Réessayer maintenant
            </button>
          )}
        </div>
      )}

      {!error && (
        <div className={`rounded-3xl border ${status.bg} p-8 mb-6 text-center transition-colors duration-500`}>
          <div className="flex justify-center mb-5">{status.icon}</div>
          <h2 className="text-2xl font-bold text-stone-800 mb-2 tracking-tight">{status.title}</h2>
          <p className="text-stone-600 leading-relaxed max-w-[250px] mx-auto">{status.message}</p>
        </div>
      )}

      {!error && result.statut === 'en_attente' && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 shadow-sm mb-6 space-y-6">
          <div className="grid grid-cols-2 gap-4 divide-x divide-stone-100">
            <div className="text-center px-2">
              <div className="text-4xl font-bold text-stone-800 tracking-tight">{result.position ?? '—'}</div>
              <div className="text-sm font-medium text-stone-500 mt-1">devant vous</div>
            </div>
            <div className="text-center px-2">
              <div className="text-4xl font-bold text-stone-800 tracking-tight">
                {result.tempsAttente === null ? '—' : `~${result.tempsAttente}`}
              </div>
              <div className="text-sm font-medium text-stone-500 mt-1">
                {result.tempsAttente === null ? 'Estimation indisponible' : 'minutes estimées'}
              </div>
            </div>
          </div>

          <div className="bg-stone-50 rounded-2xl p-4 flex gap-3 border border-stone-100 items-start">
            <div className="text-stone-400 mt-0.5">
              <MapPin className="w-5 h-5" />
            </div>
            <p className="text-sm text-stone-600 leading-relaxed">
              Merci de rester à proximité de la salle d'attente. Le médecin vous appellera par votre nom.
            </p>
          </div>
        </div>
      )}

      <div className="mt-auto pt-6">
        <div className="flex flex-col items-center gap-1.5 mb-6">
          <div className="flex items-center justify-center gap-2 text-xs font-medium text-stone-400 bg-stone-100/50 py-2 px-4 rounded-full w-fit border border-stone-200/50">
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-teal-600" style={{ animationDuration: '3s' }} />
            <span>{loading ? 'Actualisation…' : `Mise à jour auto dans ${countdown} s`}</span>
          </div>
          {lastRefresh && (
            <span className="text-[11px] text-stone-400">
              Dernière mise à jour : {lastRefresh.toLocaleTimeString('fr-FR', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </span>
          )}
        </div>

        <button
          onClick={onReset}
          className="w-full py-3.5 border border-stone-200 text-stone-600 bg-white rounded-xl font-medium hover:bg-stone-50 hover:text-stone-900 transition-all text-sm shadow-sm"
        >
          Vérifier un autre dossier
        </button>
      </div>
    </div>
  );
}
