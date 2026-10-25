const formatBudget = (budget) => {
  if (budget === null || budget === undefined) return 'Budget not specified';
  if (typeof budget === 'number') return `$${budget.toLocaleString()}`;
  return String(budget);
};

const formatDate = (value) => {
  if (!value) return 'Unknown date';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
};

const GigCard = ({ title, description, budget, status, createdAt, ownerName, ownerInitial, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="group w-full rounded-2xl border border-white/[0.08] bg-white/[0.035] p-5 text-left shadow-xl shadow-black/20 backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-white/25 hover:bg-white/[0.06] focus:outline-none focus:ring-2 focus:ring-white/60"
  >
    {/* Header with Status Badge */}
    <div className="flex items-start justify-between gap-3 mb-4">
      <div className="flex-1">
        <h3 className="font-display text-lg font-bold text-white transition-colors line-clamp-1 group-hover:text-zinc-200">
          {title}
        </h3>
      </div>
      <span className="rounded-full border border-emerald-300/15 bg-emerald-300/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-emerald-200">
        {status || 'open'}
      </span>
    </div>

    {/* Description */}
    <p className="mb-5 line-clamp-2 text-sm leading-relaxed text-slate-400">
      {description || 'No description provided.'}
    </p>

    {/* Footer with Budget, Owner, and Date */}
    <div className="flex items-center justify-between border-t border-white/[0.08] pt-4">
      <div className="flex items-center gap-3">
        {/* Owner Avatar */}
        <div className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.08]">
          <span className="text-xs font-bold text-zinc-200">
            {ownerInitial || '?'}
          </span>
        </div>
        <div className="text-xs text-slate-500">
          {ownerName || 'Anonymous'}
        </div>
      </div>
      
      <div className="text-right space-y-1">
        <div className="text-sm font-bold text-white">
          {formatBudget(budget)}
        </div>
        <div className="text-xs text-slate-500">
          {formatDate(createdAt)}
        </div>
      </div>
    </div>
  </button>
);

export default GigCard;
