import { useParams } from 'react-router-dom';
import { AlertCircle, MapPin, RefreshCw, Shield, Smartphone } from 'lucide-react';
import { usePatientTracking } from './usePatientTracking';
import PatientLookupForm from './patient/PatientLookupForm';
import PatientStatusView from './patient/PatientStatusView';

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

        {!checkResult ? (
          <PatientLookupForm
            code={code}
            telephone={telephone}
            error={error}
            loading={loading}
            limited={limited}
            countdown={countdown}
            onCodeChange={setCode}
            onTelephoneChange={setTelephone}
            onSubmit={handleCheck}
          />
        ) : (
          <PatientStatusView
            result={checkResult}
            error={error}
            loading={loading}
            limited={limited}
            countdown={countdown}
            lastRefresh={lastRefresh}
            onRetry={retry}
            onReset={handleReset}
          />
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
