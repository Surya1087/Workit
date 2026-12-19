import { useQuery, useQueryClient } from '@tanstack/react-query';
import { keys, invalidateGig } from '../services/queries';
import Button from '../components/ui/Button';
import DashboardHeader from '../components/ui/DashboardHeader';
import { Confirm, Notice, Loading, Empty } from '../components/ui/Feedback';
import Dialog from '../components/ui/Dialog';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApiClient } from '../hooks/useApiClient';

const BidsDashboard = () => {
  const cache = useQueryClient();
  const { client, isLoaded } = useApiClient();
  const { data: bids = [], isPending: loading, error: loadError, refetch } = useQuery({
    queryKey: keys.bids,
    queryFn: async ({ signal }) => (await client.get('/bids/my', { signal })).data.data,
  });
  const [withdrawError, setError] = useState(null);
  const error = withdrawError || (loadError && 'Failed to load bids');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('recent');
  const [withdrawingId, setWithdrawingId] = useState(null);
  const [showWithdrawConfirm, setShowWithdrawConfirm] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // Filter bids
  const filteredBids = useMemo(() => {
    let filtered = [...bids];

    if (statusFilter !== 'all') {
      filtered = filtered.filter((bid) => bid.status === statusFilter);
    }

    return filtered;
  }, [bids, statusFilter]);

  // Sort bids
  const sortedBids = useMemo(() => {
    let sorted = [...filteredBids];

    if (sortBy === 'recent') {
      sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (sortBy === 'oldest') {
      sorted.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    } else if (sortBy === 'highest-price') {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'lowest-price') {
      sorted.sort((a, b) => a.price - b.price);
    }

    return sorted;
  }, [filteredBids, sortBy]);

  // Calculate stats
  const stats = useMemo(() => {
    return {
      total: bids.length,
      pending: bids.filter((b) => b.status === 'pending').length,
      hired: bids.filter((b) => b.status === 'hired').length,
      rejected: bids.filter((b) => b.status === 'rejected').length,
      totalValue: bids
        .filter((b) => b.status === 'pending')
        .reduce((sum, b) => sum + (b.price || 0), 0),
    };
  }, [bids]);

  // Format currency
  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value);
  };

  // Format date
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
  };

  const handleWithdrawBid = async (bid) => {
    const bidId = bid.id;
    if (!client) return;

    setWithdrawingId(bidId);
    setShowWithdrawConfirm(null);
    setError(null);

    try {
      await client.delete(`/bids/${bidId}`);
      await invalidateGig(cache, bid.gig.id);
      setSuccessMessage('Your proposal was withdrawn and is no longer visible to the gig owner.');
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to withdraw bid');
    } finally {
      setWithdrawingId(null);
    }
  };

  const target = bids.find(bid => bid.id === showWithdrawConfirm);
  return (
    <>
      <DashboardHeader />
      <div className="actions justify-between mb-5">
        <h1>Your bids</h1>
        <p className="text-muted">Pending value <strong className="ml-1 text-ink">{formatCurrency(stats.totalValue)}</strong></p>
      </div>
      {successMessage && <Notice success dismiss={() => setSuccessMessage(null)}>{successMessage}</Notice>}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="tabs max-sm:gap-x-3 max-sm:text-sm max-sm:justify-between max-sm:w-full">
          {['all', 'pending', 'hired', 'rejected'].map(status => (
            <button key={status} className="tab capitalize" aria-pressed={statusFilter === status} onClick={() => setStatusFilter(status)}>
              {status} <span className="text-sm">{status === 'all' ? stats.total : stats[status]}</span>
            </button>
          ))}
        </div>
        <select className="field" aria-label="Sort bids" value={sortBy} onChange={e => setSortBy(e.target.value)}>
          <option value="recent">Most recent</option>
          <option value="oldest">Oldest first</option>
          <option value="highest-price">Highest bid</option>
          <option value="lowest-price">Lowest bid</option>
        </select>
      </div>
      {!isLoaded || loading ? <Loading>Loading bids…</Loading> : error ? (
        <Notice retry={() => { setError(null); refetch(); }}>{error}</Notice>
      ) : sortedBids.length ? (
        <div className="list">
          {sortedBids.map(bid => (
            <article key={bid.id} className="row sm:grid-cols-[minmax(0,1fr)_auto]">
              <div>
                <div className="actions">
                  <h2 className="text-lg"><Link className="row-link" to={`/gigs/${bid.gig.id}`}>{bid.gig.title}</Link></h2>
                  <span className="status" data-status={bid.status}>{bid.status}</span>
                </div>
                <p className="text-muted line-clamp-2 mt-2">{bid.message}</p>
                <p className="hint mt-3">Budget {formatCurrency(bid.gig.budget)} · Submitted {formatDate(bid.createdAt)}</p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 sm:flex-col sm:items-end">
                <p>Your bid <strong className="money ml-1">{formatCurrency(bid.price)}</strong></p>
                {bid.status === 'pending' && <Button size="sm" className="relative text-rose-300" variant="ghost" onClick={() => setShowWithdrawConfirm(bid.id)} disabled={withdrawingId === bid.id}>
                  {withdrawingId === bid.id ? 'Withdrawing…' : 'Withdraw bid'}
                </Button>}
              </div>
            </article>
          ))}
        </div>
      ) : <Empty title={statusFilter === 'all' ? 'No bids yet' : `No ${statusFilter} bids`}
        action={bids.length ? <Button variant="secondary" onClick={() => setStatusFilter('all')}>Show all bids</Button> : <Button as={Link} to="/gigs">Browse gigs</Button>}>
        {bids.length ? 'Choose another status to see your proposals.' : 'Find a project and send your first proposal.'}
      </Empty>}
      {target && <Dialog label="Withdraw bid" onDismiss={() => setShowWithdrawConfirm(null)}>
        <Confirm title="Withdraw bid?" label="Withdraw bid" cancelLabel="Keep bid" onCancel={() => setShowWithdrawConfirm(null)} onConfirm={() => handleWithdrawBid(target)}>
          Your proposal for “{target.gig.title}” will be permanently removed.
        </Confirm>
      </Dialog>}
    </>
  );
};

export default BidsDashboard;
