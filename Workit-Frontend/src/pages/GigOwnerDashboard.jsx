import { useQueryClient } from '@tanstack/react-query';
import { keys } from '../services/queries';
import Dialog from '../components/ui/Dialog';
import { useState } from 'react';
import { useGigPage } from '../hooks/useGigPage';
import Pagination from '../components/ui/Pagination';
import Button from '../components/ui/Button';
import DashboardHeader from '../components/ui/DashboardHeader';
import GigSkeleton from '../components/domain/GigSkeleton';
import GigCard from '../components/domain/GigCard';
import { Confirm, Notice, Empty } from '../components/ui/Feedback';
import { Link } from 'react-router-dom';
import { useApiClient } from '../hooks/useApiClient';

const GigOwnerDashboard = () => {
  const cache = useQueryClient();
  const { client } = useApiClient();
  const results = useGigPage('/gigs/my');
  const { gigs, loading, summary } = results;
  const [deleteError, setError] = useState(null);
  const error = deleteError || results.error;
  const [deletingId, setDeletingId] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  const handleDeleteGig = async (gigId) => {
    if (!client) return;

    setDeletingId(gigId);
    setShowDeleteConfirm(null);
    
    try {
      await client.delete(`/gigs/${gigId}`);
      
      cache.removeQueries({ queryKey: keys.gig(gigId) });
      cache.invalidateQueries({ queryKey: keys.listings });
      
      setSuccessMessage('Gig deleted.');
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      const message = err?.response?.data?.error || 'Failed to delete gig';
      setError(message);
      setTimeout(() => setError(null), 3000);
    } finally {
      setDeletingId(null);
    }
  };

  const target = gigs.find(gig => gig.id === showDeleteConfirm);
  return (
    <>
      <DashboardHeader />
      <div className="actions justify-between mb-6">
        <h1>Your gigs</h1>
        <Button as={Link} to="/gigs/new" size="sm" className="sm:hidden">Post a gig</Button>
      </div>
      {summary && <section className="panel inset mb-6 space-y-4" aria-label="Gig summary">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 wrap-anywhere">
          {[['Posted', summary.total], ['Open gigs', summary.open], ['Assigned', summary.assigned],
            ['Total budget', '$' + summary.budget.toLocaleString('en-US')]].map(([label, value]) =>
            <div key={label}><p className="hint">{label}</p><strong className="font-display text-xl">{value}</strong></div>)}

        </div>
        <progress className="w-full accent-brand h-2" aria-label="Assigned gigs" max={summary.total || 1} value={summary.assigned} />
        {results.page === 1 && <div className="actions text-sm">
          <span className="hint">Recent activity</span>
          {gigs.slice(0, 3).map(gig => <Link className="inline-link truncate max-w-full" key={gig.id} to={'/gigs/' + gig.id}>{gig.title}</Link>)}
        </div>}
      </section>}
      {successMessage && <Notice success dismiss={() => setSuccessMessage(null)}>{successMessage}</Notice>}
      {error && <Notice retry={results.error ? results.reload : null} dismiss={deleteError ? () => setError(null) : null}>{error}</Notice>}
      {loading ? <GigSkeleton>Loading your gigs…</GigSkeleton> : gigs.length ? (
        <div className="list mb-6">
          {gigs.map(gig => <GigCard key={gig.id} gig={gig} actions={<>
            <Button variant="secondary" size="sm" as={Link} to={`/gigs/${gig.id}`}>View bids</Button>
            <Button variant="ghost" size="sm" className="text-rose-300" onClick={() => setShowDeleteConfirm(gig.id)} disabled={deletingId === gig.id}>
              {deletingId === gig.id ? 'Deleting…' : 'Delete'}
            </Button>
          </>} />)}
        </div>
      ) : !error && <Empty title="No gigs posted yet" action={<Button as={Link} to="/gigs/new">Post a gig</Button>}>Share a project brief to start receiving proposals.</Empty>}
      <Pagination {...results} />
      {target && <Dialog label="Delete gig" onDismiss={() => setShowDeleteConfirm(null)}>
        <Confirm title="Delete gig?" label="Delete gig" onCancel={() => setShowDeleteConfirm(null)} onConfirm={() => handleDeleteGig(target.id)}>
          This permanently removes “{target.title}” and its proposals.
        </Confirm>
      </Dialog>}
    </>
  );
};

export default GigOwnerDashboard;
