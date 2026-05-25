import { useEffect, useState } from 'react';
import api from '../services/api';
import { toast } from 'react-hot-toast';
import { Plus, Edit2, Trash2, Users, X, Check } from 'lucide-react';

const ROLES = { admin: 'Administrateur', supervisor: 'Superviseur', agent: 'Agent' };
const ROLE_COLORS = {
  admin: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  supervisor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  agent: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
};

const EMPTY = { name: '', email: '', password: '', role: 'agent', supervisor_id: '' };

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [supervisors, setSupervisors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'create' | user object
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/users');
      setUsers(res.data);
      setSupervisors(res.data.filter(u => u.role === 'supervisor'));
    } catch { toast.error('Erreur de chargement.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => { setForm(EMPTY); setModal('create'); };
  const openEdit = (u) => { setForm({ name: u.name, email: u.email, password: '', role: u.role, supervisor_id: u.supervisor_id || '' }); setModal(u); };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (modal === 'create') {
        await api.post('/users', form);
        toast.success('Utilisateur créé !');
      } else {
        const payload = { ...form };
        if (!payload.password) delete payload.password;
        await api.put(`/users/${modal.id}`, payload);
        toast.success('Utilisateur mis à jour !');
      }
      setModal(null); load();
    } catch (e) {
      const errors = e.response?.data?.errors;
      if (errors) Object.values(errors).forEach(msgs => msgs.forEach(m => toast.error(m)));
      else toast.error('Erreur.');
    } finally { setSaving(false); }
  };

  const handleDelete = async (u) => {
    if (!confirm(`Supprimer "${u.name}" ?`)) return;
    try { await api.delete(`/users/${u.id}`); toast.success('Supprimé.'); load(); }
    catch { toast.error('Erreur lors de la suppression.'); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Gestion des utilisateurs</h1>
          <p className="text-slate-400 text-sm mt-1">Création, rôles et affectation des agents.</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-colors shadow-lg shadow-blue-600/20">
          <Plus className="w-4 h-4" /> Nouvel utilisateur
        </button>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center gap-2">
          <Users className="w-5 h-5 text-blue-400" />
          <span className="text-white font-semibold">{users.length} utilisateur(s)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-800/50">
              <tr>
                {['Nom', 'Email', 'Rôle', 'Superviseur', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-slate-400 font-medium text-xs uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <tr><td colSpan={5} className="py-12 text-center"><div className="flex justify-center"><div className="w-6 h-6 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" /></div></td></tr>
              ) : users.map(u => (
                <tr key={u.id} className="hover:bg-slate-800/50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold">
                        {u.name?.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-white font-medium">{u.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-400">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${ROLE_COLORS[u.role]}`}>
                      {ROLES[u.role]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-400">{u.supervisor?.name ?? '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button onClick={() => openEdit(u)} className="p-1.5 text-slate-400 hover:text-blue-400 transition-colors"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => handleDelete(u)} className="p-1.5 text-slate-400 hover:text-red-400 transition-colors"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Create/Edit */}
      {modal !== null && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-white font-semibold text-lg">{modal === 'create' ? 'Créer un utilisateur' : 'Modifier l\'utilisateur'}</h3>
              <button onClick={() => setModal(null)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              {[
                { label: 'Nom complet', name: 'name', type: 'text', ph: 'Jean Dupont' },
                { label: 'Email', name: 'email', type: 'email', ph: 'jean@example.com' },
                { label: modal === 'create' ? 'Mot de passe' : 'Nouveau mot de passe (optionnel)', name: 'password', type: 'password', ph: '••••••••' },
              ].map(({ label, name, type, ph }) => (
                <div key={name}>
                  <label className="block text-sm font-medium text-slate-300 mb-2">{label}</label>
                  <input type={type} value={form[name]} onChange={e => setForm({ ...form, [name]: e.target.value })}
                    placeholder={ph}
                    className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Rôle</label>
                <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="agent">Agent</option>
                  <option value="supervisor">Superviseur</option>
                  <option value="admin">Administrateur</option>
                </select>
              </div>
              {form.role === 'agent' && (
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Superviseur assigné</label>
                  <select value={form.supervisor_id} onChange={e => setForm({ ...form, supervisor_id: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">— Aucun superviseur —</option>
                    {supervisors.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              )}
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setModal(null)} className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-sm font-medium transition-colors">Annuler</button>
              <button onClick={handleSave} disabled={saving}
                className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium transition-colors disabled:opacity-40 flex items-center justify-center gap-2">
                <Check className="w-4 h-4" /> {saving ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
