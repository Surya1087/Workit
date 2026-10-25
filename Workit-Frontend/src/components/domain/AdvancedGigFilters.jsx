import { useState } from 'react';

const AdvancedGigFilters = ({ onFilterChange, isOpen, onClose }) => {
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const handleApply = () => {
    onFilterChange({
      minBudget,
      maxBudget,
      startDate,
      endDate,
    });
    onClose();
  };

  const handleReset = () => {
    setMinBudget('');
    setMaxBudget('');
    setStartDate('');
    setEndDate('');
    onFilterChange({
      minBudget: '',
      maxBudget: '',
      startDate: '',
      endDate: '',
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div
        className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-white/10 bg-slate-900/95 p-6 shadow-2xl shadow-slate-950/50 backdrop-blur-xl md:w-96 md:rounded-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="advanced-filters-title"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 id="advanced-filters-title" className="text-xl font-bold text-white">Advanced Filters</h2>
          <button
            onClick={onClose}
            className="text-zinc-400 hover:text-white transition"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-6">
          {/* Budget Range */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-white">Budget Range</label>
            <div className="flex gap-3">
              <div className="flex-1">
                <input
                  type="number"
                  placeholder="Min budget"
                  value={minBudget}
                  onChange={(e) => setMinBudget(e.target.value)}
                   className="w-full rounded-lg border border-white/[0.1] bg-white/[0.045] px-3 py-2 text-sm text-white outline-none placeholder:text-slate-600 focus:border-white/30"
                />
              </div>
              <div className="flex-1">
                <input
                  type="number"
                  placeholder="Max budget"
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(e.target.value)}
                   className="w-full rounded-lg border border-white/[0.1] bg-white/[0.045] px-3 py-2 text-sm text-white outline-none placeholder:text-slate-600 focus:border-white/30"
                />
              </div>
            </div>
            {minBudget || maxBudget ? (
              <p className="text-xs text-zinc-400">
                ${minBudget || '0'} - ${maxBudget || 'any'}
              </p>
            ) : null}
          </div>

          {/* Date Range */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-white">Posted Date Range</label>
            <div className="flex gap-3">
              <div className="flex-1">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                   className="w-full rounded-lg border border-white/[0.1] bg-white/[0.045] px-3 py-2 text-sm text-white outline-none focus:border-white/30"
                />
              </div>
              <div className="flex-1">
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                   className="w-full rounded-lg border border-white/[0.1] bg-white/[0.045] px-3 py-2 text-sm text-white outline-none focus:border-white/30"
                />
              </div>
            </div>
          </div>

          {/* Active Filters Summary */}
          {(minBudget || maxBudget || startDate || endDate) && (
             <div className="rounded-lg border border-white/[0.08] bg-white/[0.04] p-3 space-y-2">
              <p className="text-xs font-semibold text-zinc-300 uppercase">Active Filters:</p>
              <div className="flex flex-wrap gap-2">
                {minBudget && (
                   <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white/10 text-zinc-200 text-xs">
                    Min: ${minBudget}
                     <button onClick={() => setMinBudget('')} className="hover:text-white">✕</button>
                  </span>
                )}
                {maxBudget && (
                   <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white/10 text-zinc-200 text-xs">
                    Max: ${maxBudget}
                     <button onClick={() => setMaxBudget('')} className="hover:text-white">✕</button>
                  </span>
                )}
                {startDate && (
                   <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-zinc-700/60 text-zinc-200 text-xs">
                    From: {new Date(startDate).toLocaleDateString()}
                     <button onClick={() => setStartDate('')} className="hover:text-white">✕</button>
                  </span>
                )}
                {endDate && (
                   <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-zinc-700/60 text-zinc-200 text-xs">
                    To: {new Date(endDate).toLocaleDateString()}
                     <button onClick={() => setEndDate('')} className="hover:text-white">✕</button>
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3 mt-6 pt-6 border-t border-zinc-800">
          <button
            onClick={handleReset}
             className="flex-1 rounded-lg border border-white/10 bg-white/[0.05] px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/[0.1]"
          >
            Reset
          </button>
          <button
            onClick={handleApply}
             className="flex-1 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200"
          >
            Apply Filters
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdvancedGigFilters;
