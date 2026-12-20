import { useState } from 'react';
import { CheckCircle2, UserPlus } from 'lucide-react';
import type { staffApi } from '../../api/patients';

type PatientFormProps = {
  addPatient: ReturnType<typeof staffApi>['addPatient'];
  onCreated: () => void;
  onError: (error: unknown) => void;
};

export default function PatientForm({ addPatient, onCreated, onError }: PatientFormProps) {
  const [formData, setFormData] = useState({ nom: '', prenom: '', age: '', telephone: '', motif: 'premier_contact' });
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving || !formData.age.trim()) return;
    setSaving(true);
    try {
      const patient = await addPatient({ ...formData, age: Number(formData.age) });
      setGeneratedCode(patient.code);
      setFormData({ nom: '', prenom: '', age: '', telephone: '', motif: 'premier_contact' });
      onCreated();
    } catch (error) {
      onError(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6 lg:p-8 mb-8">
      <h2 className="text-lg font-semibold text-stone-800 mb-6 flex items-center gap-2">
        <UserPlus className="w-5 h-5 text-stone-400" />
        Nouveau Dossier Patient
      </h2>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-3">
          <label className="block text-sm font-medium text-stone-700 mb-1.5">Nom</label>
          <input type="text" required value={formData.nom} onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
            className="w-full px-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all placeholder:text-stone-400" placeholder="Dupont" />
        </div>
        <div className="lg:col-span-3">
          <label className="block text-sm font-medium text-stone-700 mb-1.5">Prénom</label>
          <input type="text" required value={formData.prenom} onChange={(e) => setFormData({ ...formData, prenom: e.target.value })}
            className="w-full px-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all placeholder:text-stone-400" placeholder="Jean" />
        </div>
        <div className="lg:col-span-2">
          <label className="block text-sm font-medium text-stone-700 mb-1.5">Âge</label>
          <input type="number" required min="0" max="120" value={formData.age} onChange={(e) => setFormData({ ...formData, age: e.target.value })}
            className="w-full px-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all placeholder:text-stone-400" placeholder="35" />
        </div>
        <div className="lg:col-span-4">
          <label className="block text-sm font-medium text-stone-700 mb-1.5">Téléphone mobile</label>
          <input type="tel" required value={formData.telephone} onChange={(e) => setFormData({ ...formData, telephone: e.target.value })}
            className="w-full px-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all placeholder:text-stone-400" placeholder="06 00 00 00 00" />
        </div>
        <div className="lg:col-span-4">
          <label className="block text-sm font-medium text-stone-700 mb-1.5">Motif de visite</label>
          <select value={formData.motif} onChange={(e) => setFormData({ ...formData, motif: e.target.value })}
            className="w-full px-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-stone-900 focus:border-stone-900 outline-none transition-all bg-white text-stone-700">
            <option value="premier_contact">Premier contact</option>
            <option value="controle">Visite de contrôle</option>
          </select>
        </div>
        <div className="md:col-span-2 lg:col-span-8 flex items-end">
          <button type="submit" disabled={saving} className="w-full bg-stone-900 text-white py-2.5 px-6 rounded-xl font-medium hover:bg-stone-800 transition-all shadow-sm flex items-center justify-center gap-2">
            <UserPlus className="w-4 h-4" />
            Générer le code d'accès
          </button>
        </div>
      </form>

      {generatedCode && (
        <div className="mt-8 p-6 bg-teal-50 border border-teal-100 rounded-2xl animate-in zoom-in-95 duration-300 text-center">
          <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm border border-teal-100/50">
            <CheckCircle2 className="w-6 h-6 text-teal-600" />
          </div>
          <h3 className="text-lg font-semibold text-teal-900 mb-1">Dossier créé avec succès</h3>
          <p className="text-sm text-teal-700 mb-4">Communiquez ce code au patient pour son suivi :</p>
          <div className="inline-block bg-white border-2 border-teal-200 rounded-xl px-8 py-3 mb-4 shadow-sm">
            <span className="text-4xl font-bold tracking-[0.2em] text-teal-800">{generatedCode}</span>
          </div>
          <button onClick={() => setGeneratedCode(null)} className="block mx-auto text-sm text-teal-700 hover:text-teal-900 font-medium px-4 py-2 hover:bg-teal-100/50 rounded-lg transition-colors">Fermer ce message</button>
        </div>
      )}
    </div>
  );
}
