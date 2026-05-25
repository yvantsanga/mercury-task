const STATUS_CONFIG = {
  draft:     { label: 'Brouillon',          color: 'bg-slate-500/20 text-slate-300 border-slate-500/30' },
  pending:   { label: 'En attente',          color: 'bg-amber-500/20 text-amber-300 border-amber-500/30' },
  validated: { label: 'Validé',             color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' },
  rejected:  { label: 'Rejeté',             color: 'bg-red-500/20 text-red-300 border-red-500/30' },
};

export default function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.draft;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${config.color}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
      {config.label}
    </span>
  );
}
