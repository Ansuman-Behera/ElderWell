const DashboardCard = ({ title, value, subtitle, icon: Icon, accent = 'emerald' }) => {
  const accentStyles = {
    emerald: 'bg-primary-light text-primary',
    teal: 'bg-secondary-light text-secondary',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
    slate: 'bg-slate-100 text-slate-700',
  };

  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm hover:shadow-md transition">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-ink-muted">{title}</p>
          <p className="mt-2 text-3xl font-bold text-ink tracking-tight">{value}</p>
          {subtitle && <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`rounded-xl p-3 ${accentStyles[accent] || accentStyles.emerald}`}>
            <Icon className="w-6 h-6" />
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardCard;