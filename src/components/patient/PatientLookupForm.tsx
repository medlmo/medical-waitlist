import { AlertCircle } from 'lucide-react';

type PatientLookupFormProps = {
  code: string;
  telephone: string;
  error: string;
  loading: boolean;
  limited: boolean;
  countdown: number;
  onCodeChange: (value: string) => void;
  onTelephoneChange: (value: string) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
};

export default function PatientLookupForm({
  code,
  telephone,
  error,
  loading,
  limited,
  countdown,
  onCodeChange,
  onTelephoneChange,
  onSubmit,
}: PatientLookupFormProps) {
  return (
    <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-6 mb-8 animate-in slide-in-from-bottom-4 duration-500">
      <form onSubmit={onSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-stone-700 mb-2">Code personnel (4 chiffres)</label>
          <input
            type="text"
            maxLength={4}
            required
            value={code}
            onChange={(event) => onCodeChange(event.target.value.replace(/\D/g, '').slice(0, 4))}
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
            onChange={(event) => onTelephoneChange(event.target.value)}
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
  );
}
