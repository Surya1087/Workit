import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApiClient } from '../hooks/useApiClient';
import { getApiErrorMessage } from '../utils/apiError';

const GigOwnerDashboard = () => {
  const { client } = useApiClient();
  const navigate = useNavigate();
  
  const [gigs, setGigs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  const fetchMyGigs = useCallback(async () => {
    if (!client) return;

    setLoading(true);
    setError(null);
    try {
      const response = await client.get('/gigs/my');
      const data = response?.data;
      const list = Array.isArray(data?.data) ? data.data : [];
      setGigs(list);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load your gigs'));
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    queueMicrotask(() => fetchMyGigs());
  }, [fetchMyGigs]);

  const handleDeleteGig = async (gigId) => {
    if (!client) return;

    setDeletingId(gigId);
    setShowDeleteConfirm(null);
    
    try {
      await client.delete(`/gigs/${gigId}`);
      
      // Remove gig from state
      setGigs((prevGigs) => prevGigs.filter((gig) => gig.id !== gigId));
      
      setSuccessMessage(`Gig deleted successfully`);
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete gig'));
      setTimeout(() => setError(null), 3000);
    } finally {
      setDeletingId(null);
    }
  };

  // ✅ NEW: Navigate to gig detail page
  const handleGigClick = (gigId) => {
    navigate(`/gigs/${gigId}`);
  };

  const openCount = gigs.filter((gig) => gig.status === 'open').length;
  const assignedCount = gigs.filter((gig) => gig.status === 'assigned').length;
  const totalBudget = gigs.reduce((sum, gig) => sum + (Number(gig.budget) || 0), 0);

  if (loading) {
    return (
      <div className="surface-panel rounded-2xl p-8 text-center">
        <div className="inline-flex items-center gap-3 text-zinc-300">
          <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <span>Loading your gigs...</span>
        </div>
      </div>
    );
  }

  if (error && gigs.length === 0) {
    return (
      <div className="rounded-2xl border border-rose-300/15 bg-rose-300/10 p-6 text-center">
        <div className="flex items-center justify-center gap-3 text-rose-200">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{error}</span>
        </div>
      </div>
    );
  }

  if (gigs.length === 0) {
    return (
      <div className="surface-panel rounded-2xl p-12 text-center space-y-4">
        <svg className="w-16 h-16 text-zinc-600 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v6m0 0v6m0-6h6m0 0h6m-6-6v-6m0 6v6m0-6h-6m0 0H0" />
        </svg>
        <div className="space-y-2">
          <p className="text-lg font-semibold text-white">No gigs posted yet</p>
          <p className="text-sm text-zinc-400">Start by posting a gig to find freelancers for your project</p>
          <Link to="/gigs/new" className="inline-flex rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-zinc-950 transition hover:bg-zinc-200">Post your first gig</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      {/* Success Message */}
      {successMessage && (
          <div className="rounded-2xl border border-emerald-300/15 bg-emerald-300/10 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 text-emerald-200">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <span>{successMessage}</span>
            </div>
            <button
              onClick={() => setSuccessMessage(null)}
              className="text-emerald-200 hover:text-emerald-100"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && gigs.length > 0 && (
        <div className="rounded-2xl border border-rose-800 bg-rose-900/30 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 text-rose-200">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{error}</span>
            </div>
            <button
              onClick={() => setError(null)}
              className="text-rose-200 hover:text-rose-100"
            >
              ✕
            </button>
          </div>
        </div>
      )}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="page-kicker">Client workspace</p><h1 className="page-title mt-2 text-4xl font-extrabold text-white">Your gigs</h1><p className="mt-2 text-sm text-slate-400">Manage the opportunities you have opened for talented people.</p></div>
          <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-zinc-200">{gigs.length} posted</span>
        </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="soft-panel rounded-2xl p-5"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Open gigs</p><p className="mt-3 font-display text-3xl font-extrabold text-white">{openCount}</p><p className="mt-1 text-xs text-slate-500">Ready for proposals</p></div>
        <div className="soft-panel rounded-2xl p-5"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Assigned</p><p className="mt-3 font-display text-3xl font-extrabold text-emerald-300">{assignedCount}</p><p className="mt-1 text-xs text-slate-500">Currently in motion</p></div>
        <div className="soft-panel rounded-2xl p-5"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Total budget</p><p className="mt-3 font-display text-3xl font-extrabold text-white">${totalBudget.toLocaleString()}</p><p className="mt-1 text-xs text-slate-500">Across your posted work</p></div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link to="/gigs/new" className="rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-zinc-950 transition hover:bg-zinc-200">+ Post a new gig</Link>
        <Link to="/dashboard/bids" className="rounded-xl border border-white/10 bg-white/[0.05] px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.1]">Review your bids</Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="surface-panel rounded-2xl p-5">
          <div className="flex items-center justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Workspace pulse</p><h2 className="mt-2 font-display text-lg font-bold text-white">Keep every opportunity moving</h2></div><span className="text-sm font-bold text-zinc-200">{gigs.length ? Math.round((assignedCount / gigs.length) * 100) : 0}%</span></div>
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/[0.07]"><div className="h-full rounded-full bg-white transition-all" style={{ width: `${gigs.length ? Math.max(assignedCount ? 8 : 0, Math.round((assignedCount / gigs.length) * 100)) : 0}%` }} /></div>
          <div className="mt-4 flex items-center justify-between text-xs text-slate-500"><span>{assignedCount} active project{assignedCount === 1 ? '' : 's'}</span><span>{openCount} waiting for proposals</span></div>
        </div>
        <div className="surface-panel rounded-2xl p-5"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Recent activity</p><div className="mt-4 space-y-3">{gigs.slice(0, 3).map((gig) => <button type="button" key={gig.id} onClick={() => handleGigClick(gig.id)} className="flex w-full items-center gap-3 text-left"><span className="h-2 w-2 rounded-full bg-white/70" /><span className="min-w-0 flex-1 truncate text-sm text-slate-300">{gig.title}</span><span className="text-xs capitalize text-slate-600">{gig.status}</span></button>)}</div></div>
      </div>
      
      <div className="grid gap-6 md:grid-cols-2">
        {gigs.map((gig) => (
          <div 
            key={gig.id} 
            className="group cursor-pointer rounded-2xl border border-white/[0.08] bg-white/[0.035] p-6 transition-all hover:-translate-y-1 hover:border-white/25 hover:bg-white/[0.06]"
            onClick={() => handleGigClick(gig.id)}
          >
            {/* Header with Status */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h3 className="text-xl font-bold text-white mb-2 group-hover:text-zinc-200 transition">{gig.title}</h3>
                <div className="flex items-center gap-3">
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                    gig.status === 'open'
                      ? 'bg-emerald-900/30 text-emerald-200 border border-emerald-800'
                      : gig.status === 'assigned'
                      ? 'bg-amber-900/30 text-amber-200 border border-amber-800'
                      : 'bg-zinc-800 text-zinc-300 border border-zinc-700'
                  }`}>
                    {gig.status.charAt(0).toUpperCase() + gig.status.slice(1)}
                  </span>
                </div>
              </div>
            </div>

            {/* Description */}
            <p className="text-zinc-400 text-sm mb-4 line-clamp-2">
              {gig.description}
            </p>

            {/* Budget */}
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm text-zinc-400">Budget</span>
              <span className="text-2xl font-bold text-white">${gig.budget}</span>
            </div>

            {/* Dates */}
            <div className="mb-6 space-y-2 text-xs text-zinc-500">
              <p>Posted: {new Date(gig.createdAt).toLocaleDateString()}</p>
              <p>Last updated: {new Date(gig.updatedAt).toLocaleDateString()}</p>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              {/* View Bids Button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleGigClick(gig.id);
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-white text-zinc-950 hover:bg-zinc-200 px-4 py-2 transition border border-white/20"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                View Bids
              </button>

              {/* Delete Button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowDeleteConfirm(gig.id);
                }}
                disabled={deletingId === gig.id}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-rose-900/20 text-rose-200 hover:bg-rose-900/40 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2 transition border border-rose-800"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                {deletingId === gig.id ? 'Deleting...' : 'Delete'}
              </button>
            </div>

            {/* Delete Confirmation Dialog */}
            {showDeleteConfirm === gig.id && (
              <div
                className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 max-w-sm w-full" role="dialog" aria-modal="true" aria-labelledby={`delete-gig-title-${gig.id}`}>
                  <h3 id={`delete-gig-title-${gig.id}`} className="text-lg font-bold text-white mb-2">Delete Gig?</h3>
                  <p className="text-zinc-400 mb-6">
                    Are you sure you want to delete "<span className="font-semibold">{gig.title}</span>"? This action cannot be undone.
                  </p>
                  <div className="flex gap-3">
                    <button
                      onClick={(event) => {
                        event.stopPropagation();
                        setShowDeleteConfirm(null);
                      }}
                      className="flex-1 px-4 py-2 rounded-lg bg-zinc-800 text-white hover:bg-zinc-700 transition"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={(event) => {
                        event.stopPropagation();
                        handleDeleteGig(gig.id);
                      }}
                      disabled={deletingId === gig.id}
                      className="flex-1 px-4 py-2 rounded-lg bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                      {deletingId === gig.id ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default GigOwnerDashboard;
