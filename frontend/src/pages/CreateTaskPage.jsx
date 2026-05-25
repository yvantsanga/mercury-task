import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { toast } from 'react-hot-toast';
import { Upload, X, ArrowLeft, Send } from 'lucide-react';

export default function CreateTaskPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    e_electra_ref: '', client_name: '', action_done: '',
    action_pending: '', treatment_date: new Date().toISOString().split('T')[0],
  });
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value });
  const handleFiles = e => setFiles(prev => [...prev, ...Array.from(e.target.files)]);
  const removeFile = idx => setFiles(prev => prev.filter((_, i) => i !== idx));
  const handleDrop = e => { e.preventDefault(); setFiles(prev => [...prev, ...Array.from(e.dataTransfer.files)]); };

  const handleSubmit = async (e, submit = false) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = new FormData();
      Object.entries(form).forEach(([k, v]) => data.append(k, v));
      files.forEach(f => data.append('attachments[]', f));
      const res = await api.post('/tasks', data, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (submit) {
        await api.post(`/tasks/${res.data.id}/submit`);
        toast.success('Tâche créée et soumise !');
      } else {
        toast.success('Tâche enregistrée en brouillon.');
      }
      navigate('/tasks');
    } catch (err) {
      const errors = err.response?.data?.errors;
      if (errors) Object.values(errors).forEach(msgs => msgs.forEach(m => toast.error(m)));
      else toast.error('Erreur lors de la création.');
    } finally { setLoading(false); }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="p-2 text-slate-400 hover:text-white bg-slate-800 rounded-xl transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-white">Nouvelle Tâche</h1>
          <p className="text-slate-400 text-sm mt-0.5">Enregistrez une nouvelle activité opérationnelle.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-white font-semibold">Informations du dossier</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Numéro E-Electra <span className="text-red-400">*</span></label>
              <input name="e_electra_ref" required value={form.e_electra_ref} onChange={handleChange}
                placeholder="EE-2026-XXXX"
                className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Client / Abonné <span className="text-red-400">*</span></label>
              <input name="client_name" required value={form.client_name} onChange={handleChange}
                placeholder="Nom du client"
                className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Date de traitement <span className="text-red-400">*</span></label>
            <input type="date" name="treatment_date" required value={form.treatment_date} onChange={handleChange}
              className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-white font-semibold">Détails de l'action</h2>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Action réalisée <span className="text-red-400">*</span></label>
            <textarea name="action_done" required rows={4} value={form.action_done} onChange={handleChange}
              placeholder="Décrivez le travail réalisé..."
              className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Action attendue (suite)</label>
            <textarea name="action_pending" rows={3} value={form.action_pending} onChange={handleChange}
              placeholder="Étapes restantes ou prochaine action..."
              className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-white font-semibold">Pièces jointes</h2>
          <div onDrop={handleDrop} onDragOver={e => e.preventDefault()}
            onClick={() => document.getElementById('file-input').click()}
            className="border-2 border-dashed border-slate-700 hover:border-blue-500 rounded-xl p-8 text-center cursor-pointer transition-colors">
            <Upload className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <p className="text-slate-300 text-sm font-medium">Glissez vos fichiers ici ou cliquez pour parcourir</p>
            <p className="text-slate-500 text-xs mt-1">PDF, Images, Documents Office — max 10 Mo</p>
            <input id="file-input" type="file" multiple className="hidden" onChange={handleFiles}
              accept=".pdf,.jpg,.jpeg,.png,.gif,.doc,.docx,.xls,.xlsx" />
          </div>
          {files.length > 0 && (
            <div className="space-y-2">
              {files.map((f, i) => (
                <div key={i} className="flex items-center gap-3 bg-slate-800 rounded-xl px-4 py-2.5">
                  <div className="w-8 h-8 bg-blue-600/20 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Upload className="w-4 h-4 text-blue-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm truncate">{f.name}</p>
                    <p className="text-slate-500 text-xs">{(f.size / 1024).toFixed(1)} Ko</p>
                  </div>
                  <button type="button" onClick={() => removeFile(i)} className="text-slate-400 hover:text-red-400 transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-3">
          <button type="submit" disabled={loading}
            className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-xl font-medium transition-colors disabled:opacity-40">
            Enregistrer en brouillon
          </button>
          <button type="button" onClick={e => handleSubmit(e, true)} disabled={loading}
            className="flex-1 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-medium transition-all disabled:opacity-40 flex items-center justify-center gap-2">
            <Send className="w-4 h-4" /> Créer & Soumettre
          </button>
        </div>
      </form>
    </div>
  );
}
