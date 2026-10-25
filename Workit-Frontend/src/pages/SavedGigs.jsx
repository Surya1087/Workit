import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApiClient } from '../hooks/useApiClient';
import GigCard from '../components/domain/GigCard';
import { getApiErrorMessage } from '../utils/apiError';

const SavedGigs = () => {
  const navigate = useNavigate();
  const { client } = useApiClient();
  const [gigs, setGigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!client) return undefined;
    let active = true;
    const load = async () => {
      try {
        const response = await client.get('/saved-gigs');
        if (active) setGigs(Array.isArray(response?.data?.data) ? response.data.data : []);
      } catch (loadError) {
        if (active) setError(getApiErrorMessage(loadError, 'Failed to load saved gigs'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [client]);

  const removeGig = async (gigId) => {
    try {
      await client.delete(`/saved-gigs/${gigId}`);
      setGigs((current) => current.filter((gig) => gig.id !== gigId));
    } catch (removeError) {
      setError(getApiErrorMessage(removeError, 'Failed to remove saved gig'));
    }
  };

  if (loading) return <div className="min-h-[50vh] flex items-center justify-center text-sm text-zinc-400">Loading saved gigs...</div>;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-medium text-zinc-400">Your shortlist</p>
        <h1 className="mt-2 text-4xl font-bold text-white">Saved Gigs</h1>
        <p className="mt-3 text-zinc-400">Keep interesting opportunities in one place and return to them later.</p>
      </div>
      {error && <div className="rounded-xl border border-rose-800 bg-rose-900/30 p-4 text-sm text-rose-200">{error}</div>}
      {gigs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-700 p-12 text-center text-zinc-400">
          You have not saved any gigs yet. Browse gigs to build your shortlist.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {gigs.map((gig) => (
            <div key={gig.id} className="relative">
              <GigCard
                title={gig.title}
                description={gig.description}
                budget={gig.budget}
                status={gig.status}
                createdAt={gig.createdAt}
                ownerName={gig.owner?.name || 'Anonymous'}
                ownerInitial={(gig.owner?.name || 'A').charAt(0).toUpperCase()}
                onClick={() => navigate(`/gigs/${gig.id}`)}
              />
              <button
                type="button"
                onClick={() => removeGig(gig.id)}
                className="absolute right-4 top-4 rounded-lg bg-rose-900/40 px-3 py-2 text-xs font-medium text-rose-200 hover:bg-rose-900/60"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SavedGigs;
