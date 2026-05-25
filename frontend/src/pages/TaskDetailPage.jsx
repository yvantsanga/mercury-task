import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import StatusBadge from '../components/StatusBadge';
import { toast } from 'react-hot-toast';
import { ArrowLeft, CheckCircle, XCircle, Send, Paperclip, MessageSquare, User, Calendar } from 'lucide-react';

export default function TaskDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rejectComment, setRejectComment] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [acting, setActing] = useState(false);

  const load = () => {
    setLoading(true);
    api.get(`/tasks/${id}`).then(r => setTask(r.data)).catch(() => toast.error('Tâche introuvable.')).finally(() => setLoading(false));
  };
  useEffect(load, [id]);

  const action = async (type, payload = {}) => {
    setActing(true);
    try {
      if (type === 'submit')   await api.post(`/tasks/${id}/submit`);
      if (type === 'validate') await api.post(`/tasks/${id}/validate`);
      if (type === 'reject')   await api.post(`/tasks/${id}/reject`, payload);
      toast.success({ submit: 'Tâche soumise !', validate: 'Tâche validée !', reject: 'Tâche rejetée.' }[type]);
      load(); setShowRejectForm(false); setRejectComment('');
    } catch (e) { toast.error(e.response?.data?.message || 'Erreur.'); }
    finally { setActing(false); }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
    </div>
  );

  if (!task) return <p className="text-slate-400 text-center py-12">Tâche introuvable.</p>;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="p-2 text-slate-400 hover:text-white bg-slate-800 rounded-xl transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-white font-mono">{task.e_electra_ref}</h1>
            <StatusBadge status={task.status} />
          </div>
          <p className="text-slate-400 text-sm mt-0.5">Client : <span className="text-white">{task.client_name}</span></p>
        </div>
      </div>

      {/* Main info */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center gap-3">
          <User className="w-5 h-5 text-blue-400 flex-shrink-0" />
          <div><p className="text-xs text-slate-500">Agent traitant</p><p className="text-white text-sm font-medium">{task.agent?.name}</p></div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center gap-3">
          <Calendar className="w-5 h-5 text-indigo-400 flex-shrink-0" />
          <div><p className="text-xs text-slate-500">Date de traitement</p><p className="text-white text-sm font-medium">{new Date(task.treatment_date).toLocaleDateString('fr-FR')}</p></div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center gap-3">
          <Paperclip className="w-5 h-5 text-emerald-400 flex-shrink-0" />
          <div><p className="text-xs text-slate-500">Pièces jointes</p><p className="text-white text-sm font-medium">{task.attachments?.length ?? 0} fichier(s)</p></div>
        </div>
      </div>

      {/* Actions */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h2 className="text-white font-semibold">Détails de l'action</h2>
        <div>
          <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">Action réalisée</p>
          <p className="text-slate-300 text-sm leading-relaxed">{task.action_done}</p>
        </div>
        {task.action_pending && (
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">Action attendue</p>
            <p className="text-slate-300 text-sm leading-relaxed">{task.action_pending}</p>
          </div>
        )}
      </div>

      {/* Supervisor comment */}
      {task.supervisor_comment && (
        <div className="bg-red-900/20 border border-red-500/30 rounded-2xl p-5 flex gap-3">
          <MessageSquare className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-red-400 text-sm font-semibold mb-1">Commentaire du superviseur</p>
            <p className="text-red-200 text-sm">{task.supervisor_comment}</p>
          </div>
        </div>
      )}

      {/* Attachments */}
      {task.attachments?.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <h2 className="text-white font-semibold mb-4">Pièces jointes</h2>
          <div className="space-y-2">
            {task.attachments.map(att => (
              <a key={att.id} href={`http://localhost:8000/storage/${att.file_path}`} target="_blank" rel="noreferrer"
                className="flex items-center gap-3 bg-slate-800 hover:bg-slate-700 rounded-xl px-4 py-2.5 transition-colors">
                <Paperclip className="w-4 h-4 text-blue-400 flex-shrink-0" />
                <span className="text-white text-sm truncate">{att.file_name}</span>
                <span className="text-slate-500 text-xs ml-auto">{att.file_type}</span>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Workflow actions */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h2 className="text-white font-semibold">Actions du workflow</h2>
        {user?.role === 'agent' && ['draft', 'rejected'].includes(task.status) && (
          <button onClick={() => action('submit')} disabled={acting}
            className="flex items-center gap-2 px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-medium transition-colors disabled:opacity-40">
            <Send className="w-4 h-4" /> Soumettre au superviseur
          </button>
        )}
        {['supervisor', 'admin'].includes(user?.role) && task.status === 'pending' && (
          <div className="flex gap-3">
            <button onClick={() => action('validate')} disabled={acting}
              className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-medium transition-colors disabled:opacity-40">
              <CheckCircle className="w-4 h-4" /> Valider
            </button>
            <button onClick={() => setShowRejectForm(!showRejectForm)} disabled={acting}
              className="flex items-center gap-2 px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-medium transition-colors disabled:opacity-40">
              <XCircle className="w-4 h-4" /> Rejeter
            </button>
          </div>
        )}
        {showRejectForm && (
          <div className="space-y-3 pt-2">
            <textarea value={rejectComment} onChange={e => setRejectComment(e.target.value)}
              rows={3} placeholder="Raison du rejet (obligatoire)..."
              className="w-full px-4 py-3 bg-slate-800 border border-red-500/40 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 resize-none" />
            <button onClick={() => action('reject', { comment: rejectComment })} disabled={acting || rejectComment.length < 5}
              className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-medium transition-colors disabled:opacity-40">
              Confirmer le rejet
            </button>
          </div>
        )}
        {['validated', 'pending'].includes(task.status) && user?.role === 'agent' && (
          <p className="text-slate-500 text-sm">Aucune action disponible pour ce statut.</p>
        )}
      </div>
    </div>
  );
}
