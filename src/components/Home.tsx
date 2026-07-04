import { Link } from 'react-router-dom';
import { Users, Activity, Building, ChevronRight, Stethoscope } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-[100dvh] bg-stone-50 flex items-center justify-center font-sans selection:bg-teal-100 selection:text-teal-900">
      <div className="container mx-auto px-4 max-w-5xl py-12">
        <div className="text-center mb-16 space-y-5">
          <div className="mx-auto w-16 h-16 bg-teal-50 text-teal-700 rounded-2xl flex items-center justify-center mb-6 shadow-sm border border-teal-100/50">
            <Activity className="w-8 h-8" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-stone-800 tracking-tight">
            File d'attente Médicale
          </h1>
          <p className="text-lg md:text-xl text-stone-500 max-w-2xl mx-auto leading-relaxed">
            Un système de gestion de salle d'attente conçu pour apporter sérénité à vos patients et fluidité à votre cabinet.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 max-w-4xl mx-auto">
          <div className="group bg-white rounded-2xl border border-stone-200 p-8 flex flex-col hover:border-teal-200 hover:shadow-lg hover:shadow-stone-200/50 transition-all duration-300">
            <div className="flex flex-col flex-1">
              <div className="w-12 h-12 bg-stone-100 text-stone-600 rounded-xl flex items-center justify-center mb-6 group-hover:bg-teal-50 group-hover:text-teal-600 transition-colors">
                <Stethoscope className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-semibold text-stone-800 mb-3 tracking-tight">Professionnels de santé</h2>
              <p className="text-stone-500 mb-8 leading-relaxed flex-1">
                Gérez votre file d'attente, coordonnez-vous avec le secrétariat et suivez vos consultations en temps réel dans un espace sécurisé.
              </p>
            </div>
            <Link
              to="/medecin"
              className="inline-flex items-center justify-between bg-stone-900 hover:bg-stone-800 text-white font-medium py-3.5 px-5 rounded-xl transition-all shadow-sm"
            >
              <span>Accéder à l'espace</span>
              <ChevronRight className="w-4 h-4 text-stone-400 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <div className="group bg-white rounded-2xl border border-stone-200 p-8 flex flex-col hover:border-teal-200 hover:shadow-lg hover:shadow-stone-200/50 transition-all duration-300">
            <div className="flex flex-col flex-1">
              <div className="w-12 h-12 bg-stone-100 text-stone-600 rounded-xl flex items-center justify-center mb-6 group-hover:bg-teal-50 group-hover:text-teal-600 transition-colors">
                <Users className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-semibold text-stone-800 mb-3 tracking-tight">Espace Patient</h2>
              <p className="text-stone-500 mb-6 leading-relaxed">
                Suivez votre position dans la file d'attente en temps réel depuis votre smartphone, pour une attente plus sereine.
              </p>
              <div className="mt-auto w-full bg-stone-50 border border-stone-100 rounded-xl p-5 text-sm text-stone-600">
                <p className="font-medium text-stone-800 mb-2 flex items-center gap-2">
                  <Building className="w-4 h-4 text-stone-400" /> Modalités d'accès
                </p>
                <p className="leading-relaxed">Scannez le QR code ou utilisez le lien unique communiqué par le secrétariat à votre arrivée au cabinet.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-16 text-center text-stone-400 text-sm flex flex-col items-center gap-3">
          <p>© {new Date().getFullYear()} File d'attente Médicale</p>
          <Link to="/admin" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-stone-400 hover:text-stone-700 hover:bg-stone-200/50 transition-colors">
            Accès administration
          </Link>
        </div>
      </div>
    </div>
  );
}
