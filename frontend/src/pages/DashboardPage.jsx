import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { ClipboardList, CheckCircle, XCircle, Clock, FileEdit, TrendingUp } from 'lucide-react';

const KPICard = ({ icon: Icon, label, value, color, sub }) => (
  <div className={`bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center gap-4 hover:border-slate-700 transition-colors`}>
    <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
      <Icon className="w-6 h-6 text-white" />
    </div>
    <div>
      <p className="text-slate-400 text-sm">{label}</p>
      <p className="text-3xl font-bold text-white">{value}</p>
      {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
    </div>
  </div>
);

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/stats')
      .then(res => setStats(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
      </div>
    );
  }

  const chartData = [
    { name: 'Brouillon', value: stats?.draft || 0, fill: '#64748b' },
    { name: 'En attente', value: stats?.pending || 0, fill: '#f59e0b' },
    { name: 'Validé', value: stats?.validated || 0, fill: '#10b981' },
    { name: 'Rejeté', value: stats?.rejected || 0, fill: '#ef4444' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Tableau de bord</h1>
        <p className="text-slate-400 text-sm mt-1">
          Bonjour, <span className="text-blue-400 font-medium">{user?.name}</span> — voici les indicateurs de la journée.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard icon={ClipboardList} label="Total tâches" value={stats?.total ?? 0} color="bg-blue-600" />
        <KPICard icon={Clock} label="En attente" value={stats?.pending ?? 0} color="bg-amber-500" sub="À valider" />
        <KPICard icon={CheckCircle} label="Validées" value={stats?.validated ?? 0} color="bg-emerald-600" />
        <KPICard icon={XCircle} label="Rejetées" value={stats?.rejected ?? 0} color="bg-red-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp className="w-5 h-5 text-blue-400" />
            <h2 className="text-white font-semibold">Répartition des tâches par statut</h2>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} barSize={40}>
              <XAxis dataKey="name" stroke="#475569" tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <YAxis stroke="#475569" tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <Tooltip
                contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', color: '#fff' }}
                cursor={{ fill: 'rgba(99,102,241,0.1)' }}
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {chartData.map((entry, index) => (
                  <rect key={index} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Today's stats + top agents */}
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <FileEdit className="w-5 h-5 text-blue-400" />
              <h2 className="text-white font-semibold">Aujourd'hui</h2>
            </div>
            <div className="text-center py-4">
              <p className="text-5xl font-bold text-white">{stats?.today ?? 0}</p>
              <p className="text-slate-400 text-sm mt-1">tâches créées</p>
            </div>
          </div>

          {stats?.top_agents?.length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <h2 className="text-white font-semibold mb-4">🏆 Top Agents</h2>
              <div className="space-y-3">
                {stats.top_agents.map((agent, i) => (
                  <div key={agent.id} className="flex items-center gap-3">
                    <span className="text-slate-500 text-sm w-5">{i + 1}.</span>
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold">
                      {agent.name?.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm truncate">{agent.name}</p>
                    </div>
                    <span className="text-emerald-400 text-sm font-semibold">{agent.validated_count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
