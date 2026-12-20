import { useParams } from 'react-router-dom';
import { Clock, AlertCircle, CheckCircle2, Users, RefreshCw, Smartphone, MapPin, Shield } from 'lucide-react';
import { usePatientTracking } from './usePatientTracking';

export default function PatientInterface() {
  const { cabinet_code = '' } = useParams<{ cabinet_code?: string }>();
  return <PatientView key={cabinet_code} cabinet_code={cabinet_code} />;
}

function PatientView({ cabinet_code }: { cabinet_code: string }) {
  const { code, setCode, telephone, setTelephone, checkResult, loading, autoLoading,
    error, lastRefresh, countdown, limited, handleCheck, handleReset, retry } = usePatientTracking(cabinet_code);

  if (!cabinet_code) {
    return (
      <div className="min-h-[100dvh] bg-stone-50 flex items-center justify-center px-4 font-sans">
        <div className="bg-white border border-stone-200 rounded-2xl shadow-sm p-8 max-w-sm w-full text-center">
          <div className="w-16 h-16 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-5">
            <AlertCircle className="w-8 h-8 text-stone-400" />
          </div>
          <h2 className="text-xl font-semibold text-stone-800 mb-2">Lien introuvable</h2>
          <p className="text-stone-500 text-sm leading-relaxed">
            Veuillez utiliser le lien ou le QR code fourni par le secrétariat médical pour accéder à votre suivi.
          </p>
        </div>
      </div>
    );
  }

  if (autoLoading) {
    return (
      <div className="min-h-[100dvh] bg-stone-50 flex items-center justify-center px-4 font-sans">
        <div className="flex flex-col items-center gap-4">
          <RefreshCw className="w-8 h-8 text-teal-600 animate-spin" />
          <p className="text-stone-500 font-medium text-sm">Chargement de votre dossier...</p>
        </div>
      </div>
    );
  }

  const getStatusMessage = () => {
    if (!checkResult) return null;
    const { statut, position } = checkResult;

    if (statut === 'en_consultation') {
      return { 
        icon: <CheckCircle2 className="w-12 h-12 text-teal-600" />, 
        bg: "bg-teal-50 border-teal-100",
        title: "C'est votre tour", 
        message: "Votre consultation est en cours. Rendez-vous en salle." 
      };
    }
    if (statut === 'termine') {
      return { 
        icon: <CheckCircle2 className="w-12 h-12 text-stone-400" />, 
        bg: "bg-stone-50 border-stone-200",
        title: "Consultation terminée", 
        message: "Merci de votre visite au cabinet aujourd'hui." 
      };
    }
    if (statut === 'annule') {
      return { 
        icon: <AlertCircle className="w-12 h-12 text-stone-500" />, 
        bg: "bg-stone-50 border-stone-200",
        title: "Rendez-vous annulé", 
        message: "Ce rendez-vous a été annulé par le secrétariat."
      };
    }
    if (position === null) {
      return {
        icon: <AlertCircle className="w-12 h-12 text-stone-500" />,
        bg: "bg-stone-50 border-stone-200",
        title: "Position indisponible",
        message: "La position dans la file n'est pas disponible pour le moment.",
      };
    }
    if (position === 0) {
      return { 
        icon: <Users className="w-12 h-12 text-stone-800" />, 
        bg: "bg-white border-stone-200 shadow-sm",
        title: "Vous êtes le prochain", 
        message: "Vous êtes en tête de file. Attendez l’appel du secrétariat."
      };
    }
    return { 
      icon: <Clock className="w-12 h-12 text-stone-600" />, 
      bg: "bg-white border-stone-200 shadow-sm",
      title: "En attente", 
      message: `Encore ${position} personne${position > 1 ? 's' : ''} avant vous.` 
    };
  };

  const status = getStatusMessage();

  return (
    <div className="min-h-[100dvh] bg-stone-50 font-sans selection:bg-teal-100 selection:text-teal-900 pb-12 flex flex-col">
      <div className="container mx-auto px-4 py-8 md:py-12 max-w-md flex-1 flex flex-col">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-white border border-stone-200 rounded-xl mb-4 shadow-sm">
            <Smartphone className="w-6 h-6 text-stone-800" />
          </div>
          <h1 className="text-2xl font-bold text-stone-800 tracking-tight mb-1">Suivi Patient</h1>
          {checkResult?.cabinet ? (
            <p className="text-stone-500 font-medium flex items-center justify-center gap-1.5 text-sm">
              <MapPin className="w-3.5 h-3.5" />
              {checkResult.cabinet.nom_cabinet}
            </p>
          ) : (
            <p className="text-stone-500 text-sm">Consultez l'avancement de la file</p>
          )}
        </div>

        {!checkResult && (
          <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-6 mb-8 animate-in slide-in-from-bottom-4 duration-500">
            <form onSubmit={handleCheck} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">Code personnel (4 chiffres)</label>
                <input
                  type="text"
                  maxLength={4}
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  className="w-full px-4 py-3.5 text-center text-3xl font-medium tracking-[0.5em] text-stone-800 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-stone-900 focus:border-stone-900 focus:bg-white outline-none transition-all placeholder:text-stone-300"
                  placeholder="••••"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">Numéro de téléphone</label>
                <input
                  type="tel"
                  required
                  value={telephone}
                  onChange={(e) => setTelephone(e.target.value)}
                  className="w-full px-4 py-3.5 text-lg font-medium text-stone-800 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-stone-900 focus:border-stone-900 focus:bg-white outline-none transition-all placeholder:text-stone-400"
                  placeholder="06 00 00 00 00"
                />
              </div>
              {error && (
                <div className="p-3.5 bg-red-50 border border-red-100 rounded-xl text-red-700 text-sm flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <p role="alert">{error}{limited && ` Réessayez dans ${countdown} s.`}</p>
                </div>
              )}
              <button
                type="submit"
                disabled={limited || loading || code.length !== 4}
                className="w-full bg-stone-900 text-white py-4 rounded-xl font-medium transition-all shadow-sm hover:bg-stone-800 disabled:opacity-50 disabled:cursor-not-allowed text-lg mt-2"
              >
                {loading ? 'Recherche en cours...' : 'Accéder à mon dossier'}
              </button>
            </form>
          </div>
        )}

        {checkResult && status && (
          <div className="animate-in zoom-in-95 duration-500 flex-1 flex flex-col">
            {error && (
              <div role="alert" className="mb-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 p-4">
                <strong>Statut non actualisé</strong>
                <p>{error} La dernière position peut avoir changé.</p>
                {!limited && <button type="button" disabled={loading} onClick={retry}
                  className="mt-2 underline font-semibold">Réessayer maintenant</button>}
              </div>
            )}
            {!error && <div className={`rounded-3xl border ${status.bg} p-8 mb-6 text-center transition-colors duration-500`}>
              <div className="flex justify-center mb-5">
                {status.icon}
              </div>
              <h2 className="text-2xl font-bold text-stone-800 mb-2 tracking-tight">{status.title}</h2>
              <p className="text-stone-600 leading-relaxed max-w-[250px] mx-auto">{status.message}</p>
            </div>}

            {!error && checkResult.statut === 'en_attente' && (
              <div className="bg-white border border-stone-200 rounded-3xl p-6 shadow-sm mb-6 space-y-6">
                <div className="grid grid-cols-2 gap-4 divide-x divide-stone-100">
                  <div className="text-center px-2">
                    <div className="text-4xl font-bold text-stone-800 tracking-tight">{checkResult.position ?? '—'}</div>
                    <div className="text-sm font-medium text-stone-500 mt-1">devant vous</div>
                  </div>
                  <div className="text-center px-2">
                    <div className="text-4xl font-bold text-stone-800 tracking-tight">
                      {checkResult.tempsAttente === null ? '—' : `~${checkResult.tempsAttente}`}
                    </div>
                    <div className="text-sm font-medium text-stone-500 mt-1">{checkResult.tempsAttente === null ? 'Estimation indisponible' : 'minutes estimées'}</div>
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
                    Dernière mise à jour : {lastRefresh.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                )}
              </div>

              <button
                onClick={handleReset}
                className="w-full py-3.5 border border-stone-200 text-stone-600 bg-white rounded-xl font-medium hover:bg-stone-50 hover:text-stone-900 transition-all text-sm shadow-sm"
              >
                Vérifier un autre dossier
              </button>
            </div>
          </div>
        )}

        {!checkResult && (
          <div className="mt-auto pt-8 text-center text-stone-400 text-xs flex items-center justify-center gap-2">
            <Shield className="w-3 h-3" />
            <span>Service sécurisé • Espace Patient</span>
          </div>
        )}
      </div>
    </div>
  );
}
