import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../hooks/useApiClient';
import { useToast } from '../../hooks/useToast';
import { validationMessage } from '../../services/validationMessage';
import Button from '../../components/ui/Button';
import { keys, invalidateGig } from '../../services/queries';
import Dialog from '../../components/ui/Dialog';
import { Confirm, Empty, Notice, Loading } from '../../components/ui/Feedback';

export default function ReceivedBids({ gig }) {
  const { client } = useApiClient();
  const cache = useQueryClient();
  const notify = useToast();
  const canBid = gig.status === 'open';
  const [confirmId, setConfirmId] = useState(null);
  const [hiringId, setHiringId] = useState(null);
  const { data: bids = [], isPending: bidsLoading, error, refetch } = useQuery({
    queryKey: keys.received(gig.id),
    queryFn: async ({ signal }) => (await client.get(`/bids/${gig.id}`, { signal })).data.data,
  });
  const target = bids.find(bid => bid.id === confirmId && bid.status === 'pending');

  const handleHire = async (bid) => {
    if (hiringId || !canBid) return;
    const name = bid.freelancer?.name || bid.freelancerName || bid.freelancer?.email || 'this freelancer';
    setConfirmId(null);
    setHiringId(bid.id);
    try {
      await client.patch(`/bids/${bid.id}/hire`, {});
      notify({
        type: 'success',
        title: 'Freelancer hired',
        message: `You hired ${name}.`,
      });
      await invalidateGig(cache, gig.id);
    } catch (error) {
      notify({
        type: 'error',
        title: 'Could not hire freelancer',
        message: validationMessage(error, 'Please try again.'),
      });
    } finally {
      setHiringId(null);
    }
  };

  return (
    <section className="space-y-4">
      <h2>Received bids</h2>
      {bidsLoading ? <Loading>Loading bids…</Loading> : error ? <Notice retry={() => refetch()}>Could not load bids.</Notice> :
        !bids.length ? <Empty title="No bids yet">Proposals will appear here as freelancers respond.</Empty> :
        <div className="list">
          {bids.map(bid => <article key={bid.id} className="row">
            <div className="actions justify-between">
              <h3>{bid.contactName || bid.freelancer?.name || bid.freelancerName}</h3>
              <span className="status" data-status={bid.status}>{bid.status}</span>
            </div>
            <p className="text-muted whitespace-pre-wrap">{bid.message}</p>
            <p className="hint">{[bid.contactEmail || bid.freelancer?.email || bid.freelancerEmail, bid.contactPhone].filter(Boolean).join(' · ')}</p>
            <div className="actions justify-between">
              <strong className="money">${bid.price.toLocaleString('en-US')}</strong>
              {canBid && bid.status === 'pending' && <Button onClick={() => setConfirmId(bid.id)} disabled={hiringId !== null}>
                {hiringId === bid.id ? 'Hiring…' : 'Hire'}
              </Button>}
            </div>
          </article>)}
        </div>}
      {target && canBid && <Dialog label="Confirm hire" onDismiss={() => setConfirmId(null)}>
        <Confirm title="Confirm hire" label="Confirm hire" variant="primary" onCancel={() => setConfirmId(null)} onConfirm={() => handleHire(target)}>
          Hire {target.freelancer?.name || target.freelancer?.email || 'this freelancer'} for ${target.price.toLocaleString('en-US')}? This assigns the gig and rejects all other pending bids.
        </Confirm>
      </Dialog>}
    </section>
  );
}
