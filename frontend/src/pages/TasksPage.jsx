import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import StatusBadge from '../components/StatusBadge';
import { Search, Plus, Filter, Eye, CheckCircle, XCircle, Send, RefreshCcw } from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function TasksPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', status: '', date: '' });
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectComment, setRejectComment] = useState('');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState(null);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, ...filters };
      const res = await api.get('/tasks', { params });
      setTasks(res.data.data);
      setMeta(res.data);
    } catch { toast.error('Erreur lors du chargement des tâches.'); }
    finally { setLoading(false); }
  }, [page, filters]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const handleSubmit = async (task) => {
    try {
      await api.post(`/tasks/${task.id}/submit`);
      toast.success('Tâche soumise au superviseur !');
      fetchTasks();
    } catch (e) { toast.error(e.response?.data?.message || 'Erreur.'); }
  };

  const handleValidate = async (task) => {
    try {
      await api.post(`/tasks/${task.id}/validate`);
      toast.success('Tâche validée !');
      fetchTasks();
    } catch (e) { toast.error(e.response?.data?.message || 'Erreur.'); }
  };

  const handleReject = async () => {
    try {
      await api.post(`/tasks/${rejectModal.id}/reject`, { comment: rejectComment });
      toast.success('Tâche rejetée.');
      setRejectModal(null); setRejectComment('');
      fetchTasks();
    } catch (e) { toast.error(e.response?.data?.message || 'Erreur.'); }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Tableau Journalier</h1>
          <p className="text-slate-400 text-sm mt-1">Gestion et suivi de toutes les tâches opérationnelles.</p>
        </div>
        {(user?.role === 'agent' || user?.role === 'admin') && (
          <Link to="/tasks/create" className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-colors shadow-lg shadow-blue-600/20">
            <Plus className="w-4 h-4" /> Nouvelle tâche
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Recherche (réf, client…)"
            value={filters.search}
            onChange={e => setFilters({ ...filters, search: e.target.value })}
            className="w-full pl-9 pr-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          value={filters.status}
          onChange={e => setFilters({ ...filters, status: e.target.value })}
          className="px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Tous les statuts</option>
          <option value="draft">Brouillon</option>
          <option value="pending">En attente</option>
          <option value="validated">Validé</option>
          <option value="rejected">Rejeté</option>
        </select>
        <input
          type="date"
          value={filters.date}
          onChange={e => setFilters({ ...filters, date: e.target.value })}
          className="px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button onClick={fetchTasks} className="p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-slate-400 hover:text-white transition-colors">
          <RefreshCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-800/50">
              <tr>
                {['Réf. E-Electra', 'Client', 'Agent', 'Date', 'Action réalisée', 'Statut', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-slate-400 font-medium text-xs uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <tr><td colSpan={7} className="py-12 text-center text-slate-500">
                  <div className="flex justify-center"><div className="w-6 h-6 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" /></div>
                </td></tr>
              ) : tasks.length === 0 ? (
                <tr><td colSpan={7} className="py-12 text-center text-slate-500">Aucune tâche trouvée.</td></tr>
              ) : tasks.map(task => (
                <tr key={task.id} className="hover:bg-slate-800/50 transition-colors">
                  <td className="px-4 py-3 text-blue-400 font-mono font-medium">{task.e_electra_ref}</td>
                  <td className="px-4 py-3 text-white">{task.client_name}</td>
                  <td className="px-4 py-3 text-slate-300">{task.agent?.name ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-400">{new Date(task.treatment_date).toLocaleDateString('fr-FR')}</td>
                  <td className="px-4 py-3 text-slate-300 max-w-xs truncate">{task.action_done}</td>
                  <td className="px-4 py-3"><StatusBadge status={task.status} /></td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Link to={`/tasks/${task.id}`} className="p-1.5 text-slate-400 hover:text-blue-400 transition-colors" title="Voir"><Eye className="w-4 h-4" /></Link>
                      {user?.role === 'agent' && ['draft', 'rejected'].includes(task.status) && (
                        <button onClick={() => handleSubmit(task)} className="p-1.5 text-slate-400 hover:text-amber-400 transition-colors" title="Soumettre"><Send className="w-4 h-4" /></button>
                      )}
                      {['supervisor', 'admin'].includes(user?.role) && task.status === 'pending' && (
                        <>
                          <button onClick={() => handleValidate(task)} className="p-1.5 text-slate-400 hover:text-emerald-400 transition-colors" title="Valider"><CheckCircle className="w-4 h-4" /></button>
                          <button onClick={() => setRejectModal(task)} className="p-1.5 text-slate-400 hover:text-red-400 transition-colors" title="Rejeter"><XCircle className="w-4 h-4" /></button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {meta && meta.last_page > 1 && (
          <div className="px-4 py-3 border-t border-slate-800 flex items-center justify-between">
            <p className="text-slate-400 text-sm">Page {meta.current_page} / {meta.last_page} ({meta.total} tâches)</p>
            <div className="flex gap-2">
              <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1.5 bg-slate-800 text-slate-300 rounded-lg text-sm disabled:opacity-40 hover:bg-slate-700 transition-colors">Précédent</button>
              <button disabled={page === meta.last_page} onClick={() => setPage(p => p + 1)} className="px-3 py-1.5 bg-slate-800 text-slate-300 rounded-lg text-sm disabled:opacity-40 hover:bg-slate-700 transition-colors">Suivant</button>
            </div>
          </div>
        )}
      </div>

      {/* Reject Modal */}
      {rejectModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <h3 className="text-white font-semibold text-lg mb-2">Rejeter la tâche</h3>
            <p className="text-slate-400 text-sm mb-4">Veuillez indiquer la raison du rejet pour <span className="text-white">{rejectModal.client_name}</span>.</p>
            <textarea
              value={rejectComment}
              onChange={e => setRejectComment(e.target.value)}
              rows={4}
              placeholder="Commentaire de rejet (obligatoire)..."
              className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
            />
            <div className="flex gap-3 mt-4">
              <button onClick={() => { setRejectModal(null); setRejectComment(''); }} className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-sm font-medium transition-colors">Annuler</button>
              <button onClick={handleReject} disabled={rejectComment.length < 5} className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-medium transition-colors disabled:opacity-40">Confirmer le rejet</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
