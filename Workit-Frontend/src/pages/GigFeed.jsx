import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApiClient } from '../hooks/useApiClient';
import { useAuth } from '@clerk/clerk-react';
import { useAuthUser } from '../hooks/useAuthUser';
import GigCard from '../components/domain/GigCard';
import AdvancedGigFilters from '../components/domain/AdvancedGigFilters';
import { getApiErrorMessage } from '../utils/apiError';

const GigFeed = () => {
  const navigate = useNavigate();
  const { isSignedIn, isLoaded: authLoaded } = useAuth();
  const { client } = useApiClient();
  const { authUser } = useAuthUser();

  const [allGigs, setAllGigs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('recent');
  const [page, setPage] = useState(1);
  const pageSize = 12;
  const [totalCount, setTotalCount] = useState(0);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState({
    minBudget: '',
    maxBudget: '',
    startDate: '',
    endDate: '',
  });
  const [savedGigs, setSavedGigs] = useState(() => {
    const saved = localStorage.getItem('savedGigs');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    if (!client) return undefined;
    let active = true;
    const loadSavedGigs = async () => {
      try {
        const response = await client.get('/saved-gigs');
        if (!active) return;
        const ids = Array.isArray(response?.data?.data) ? response.data.data.map((gig) => gig.id) : [];
        setSavedGigs(ids);
        localStorage.setItem('savedGigs', JSON.stringify(ids));
      } catch {
        // Local storage remains a safe fallback if the saved-gigs endpoint is unavailable.
      }
    };
    loadSavedGigs();
    return () => {
      active = false;
    };
  }, [client]);

  useEffect(() => {
    if (authLoaded === true && isSignedIn === false) {
      window.location.href = '/login';
      return;
    }
  }, [authLoaded, isSignedIn]);

  const query = useMemo(() => {
    const params = {};
    if (search.trim()) params.search = search.trim();
    if (statusFilter !== 'all') params.status = statusFilter;
    if (advancedFilters.minBudget) params.minBudget = advancedFilters.minBudget;
    if (advancedFilters.maxBudget) params.maxBudget = advancedFilters.maxBudget;
    if (advancedFilters.startDate) params.startDate = advancedFilters.startDate;
    if (advancedFilters.endDate) params.endDate = advancedFilters.endDate;
    if (sortBy) params.sort = sortBy;
    params.limit = pageSize;
    params.skip = (page - 1) * pageSize;
    return params;
  }, [search, statusFilter, advancedFilters, sortBy, page]);

  useEffect(() => {
    if (!client) return;

    let active = true;
    const fetchGigs = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await client.get('/gigs', { params: query });
        if (!active) return;
        const data = response?.data;
        const list = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
        setAllGigs(list);
        setTotalCount(Number(data?.total) || list.length);
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load gigs'));
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchGigs();

    return () => {
      active = false;
    };
  }, [client, query]);

  // ✅ FILTER OUT CURRENT USER'S GIGS ON FRONTEND
  const gigs = useMemo(() => {
    if (!authUser || !authUser.id) return allGigs;

    return allGigs.filter((gig) => {
      // Get the owner's MongoDB ID from the gig
      const gigOwnerId = gig.ownerId || gig.owner?.id;
      const currentUserId = authUser.id;

      // Filter out gigs owned by current user
      const isMyGig = gigOwnerId === currentUserId;
      
      if (isMyGig) {
        console.log('🚫 Filtered out my gig:', gig.title);
      }

      return !isMyGig;
    });
  }, [allGigs, authUser]);

  const sortedGigs = useMemo(() => {
    let sorted = [...gigs];
    
    if (sortBy === 'recent') {
      sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (sortBy === 'oldest') {
      sorted.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    } else if (sortBy === 'highest-budget') {
      sorted.sort((a, b) => b.budget - a.budget);
    } else if (sortBy === 'lowest-budget') {
      sorted.sort((a, b) => a.budget - b.budget);
    }
    
    return sorted;
  }, [gigs, sortBy]);

  const toggleSaveGig = async (gigId) => {
    const wasSaved = savedGigs.includes(gigId);
    const updated = wasSaved
      ? savedGigs.filter((id) => id !== gigId)
      : [...savedGigs, gigId];
    setSavedGigs(updated);
    localStorage.setItem('savedGigs', JSON.stringify(updated));

    try {
      if (wasSaved) {
        await client.delete(`/saved-gigs/${gigId}`);
      } else {
        await client.post(`/saved-gigs/${gigId}`);
      }
    } catch (saveError) {
      setSavedGigs(savedGigs);
      localStorage.setItem('savedGigs', JSON.stringify(savedGigs));
      setError(getApiErrorMessage(saveError, 'Unable to update saved gigs'));
    }
  };

  const statusCounts = useMemo(() => {
    return {
      all: gigs.length,
      open: gigs.filter((g) => g.status === 'open').length,
    };
  }, [gigs]);

  const hasActiveFilters = search || advancedFilters.minBudget || advancedFilters.maxBudget || 
                          advancedFilters.startDate || advancedFilters.endDate;

  if (!authLoaded) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-white text-center">
          <div className="animate-spin h-8 w-8 border-4 border-white border-t-transparent rounded-full mx-auto mb-4"></div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (!isSignedIn) return null;

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5">
          <svg className="w-4 h-4 text-zinc-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2h-3V3a1 1 0 00-1-1h-4a1 1 0 00-1 1v1H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0H4" />
          </svg>
          <span className="text-xs font-semibold text-zinc-200">Explore opportunities</span>
        </div>
        <h1 className="page-title text-4xl font-extrabold text-white md:text-5xl">Find work worth doing.</h1>
        <p className="max-w-2xl text-base leading-7 text-slate-400">
          Discover exciting projects that match your skills and start building your portfolio today.
        </p>
        </div>
        <div className="hidden rounded-2xl border border-white/[0.08] bg-white/[0.035] px-4 py-3 text-right lg:block"><p className="text-xs text-slate-500">Open marketplace</p><p className="mt-1 font-display text-2xl font-bold text-white">{totalCount}</p><p className="text-xs text-slate-500">opportunities to explore</p></div>
      </div>

      <div className="surface-panel flex flex-col gap-4 rounded-2xl p-4 md:flex-row md:items-center md:justify-between">
        <div className="flex-1 relative">
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search gigs by title or description..."
            className="w-full rounded-xl border border-white/[0.1] bg-white/[0.045] py-3 pl-12 pr-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-white/30 focus:bg-white/[0.06]"
          />
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowAdvancedFilters(true)}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
              hasActiveFilters
                ? 'bg-white text-zinc-950 hover:bg-zinc-200'
                : 'bg-white/[0.06] text-slate-300 hover:bg-white/[0.1]'
            }`}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
            Filters {hasActiveFilters && '✓'}
          </button>
          <Link
            to="/gigs/new"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-zinc-950 shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:bg-zinc-200"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Post a Gig
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3">
        <button
          onClick={() => setStatusFilter('all')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            statusFilter === 'all'
              ? 'bg-white text-slate-950'
              : 'bg-white/[0.06] text-slate-300 hover:bg-white/[0.1]'
          }`}
        >
          All ({statusCounts.all})
        </button>
        <button
          onClick={() => setStatusFilter('open')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            statusFilter === 'open'
              ? 'bg-emerald-500 text-slate-950'
              : 'bg-white/[0.06] text-slate-300 hover:bg-white/[0.1]'
          }`}
        >
          Open ({statusCounts.open})
        </button>
      </div>

      <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4">
        <div className="text-sm text-slate-400">
          {sortedGigs.length} {sortedGigs.length === 1 ? 'gig' : 'gigs'} available
        </div>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="rounded-xl border border-white/[0.1] bg-white/[0.045] px-4 py-2 text-sm text-white outline-none focus:border-white/30"
        >
          <option value="recent">Most Recent</option>
          <option value="oldest">Oldest First</option>
          <option value="highest-budget">Highest Budget</option>
          <option value="lowest-budget">Lowest Budget</option>
        </select>
      </div>

      {loading && (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/30 p-8 text-center">
          <div className="inline-flex items-center gap-3 text-zinc-300">
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <span>Loading gigs...</span>
          </div>
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl border border-rose-800 bg-rose-900/30 p-6 text-center">
          <div className="flex items-center justify-center gap-3 text-rose-200">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{error}</span>
          </div>
        </div>
      )}

      {!loading && !error && sortedGigs.length === 0 && (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/30 p-12 text-center space-y-4">
          <svg className="w-16 h-16 text-zinc-600 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <div className="space-y-2">
            <p className="text-lg font-semibold text-white">No gigs found</p>
            <p className="text-sm text-zinc-400">
              {search ? 'Try adjusting your search terms' : 'Try changing the filters'} or check back later for new opportunities
            </p>
          </div>
        </div>
      )}

      {!loading && !error && sortedGigs.length > 0 && (
        <div className="grid gap-6 md:grid-cols-2">
          {sortedGigs.map((gig) => {
            const id = gig._id || gig.id;
            const owner = gig.owner || {};
            const ownerName = owner.name || 'Anonymous';
            const ownerInitial = ownerName.charAt(0).toUpperCase();
            const isSaved = savedGigs.includes(id);
            
            return (
              <div key={id} className="relative">
                <GigCard
                  title={gig.title}
                  description={gig.description}
                  budget={gig.budget}
                  status={gig.status}
                  createdAt={gig.createdAt}
                  ownerName={ownerName}
                  ownerInitial={ownerInitial}
                  onClick={() => navigate(`/gigs/${id}`)}
                />
                <button
                  onClick={() => toggleSaveGig(id)}
                  aria-label={isSaved ? 'Remove gig from saved gigs' : 'Save gig'}
                  className={`absolute top-4 right-4 p-2 rounded-lg transition ${
                    isSaved
                      ? 'bg-yellow-600 text-yellow-100'
                      : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                  }`}
                  title={isSaved ? 'Saved' : 'Save gig'}
                >
                  <svg className="w-5 h-5" fill={isSaved ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 19V5z" />
                  </svg>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {!loading && !error && totalCount > pageSize && (
        <div className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page === 1}
            className="rounded-lg bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-200 transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Previous
          </button>
          <span className="text-sm text-zinc-400">
            Page {page} of {Math.ceil(totalCount / pageSize)}
          </span>
          <button
            type="button"
            onClick={() => setPage((current) => Math.min(Math.ceil(totalCount / pageSize), current + 1))}
            disabled={page >= Math.ceil(totalCount / pageSize)}
            className="rounded-lg bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-200 transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}

      <AdvancedGigFilters
        isOpen={showAdvancedFilters}
        onClose={() => setShowAdvancedFilters(false)}
        onFilterChange={setAdvancedFilters}
      />
    </div>
  );
};

export default GigFeed;
