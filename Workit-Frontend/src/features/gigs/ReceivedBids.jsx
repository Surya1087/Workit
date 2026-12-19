import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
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
  const [target, setTarget] = useState(null);
  const [selection, setSelection] = useState([]);
  const [sort, setSort] = useState('recent');
  const [hiringId, setHiringId] = useState(null);
  const { data: bids = [], isPending: bidsLoading, error, refetch } = useQuery({
    queryKey: keys.received(gig.id),
    queryFn: async ({ signal }) => (await client.get(`/bids/${gig.id}`, { signal })).data.data,
  });
  const selected = bids.filter(bid => selection.includes(bid.id) && bid.status === 'pending');
  const comparing = canBid && selected.length === 2;
  const ordered = [...bids];
  if (sort === 'price') ordered.sort((a, b) => a.price - b.price);
  if (!canBid) ordered.sort((a, b) => Number(b.status === 'hired') - Number(a.status === 'hired'));

  function toggleComparison(bid) {
    const ids = selected.map(item => item.id);
    setSelection(ids.includes(bid.id) ? ids.filter(id => id !== bid.id) : [...ids, bid.id]);
  }

  const handleHire = async (bid) => {
    if (hiringId || !canBid) return;
    const name = bid.contactName || bid.freelancer?.name || bid.freelancerName || 'this freelancer';
    setTarget(null);
    setHiringId(bid.id);
    try {
      await client.patch(`/bids/${bid.id}/hire`, { expectedUpdatedAt: bid.updatedAt });
      notify({
        type: 'success',
        title: 'Freelancer hired',
        message: `You hired ${name}.`,
      });
      await invalidateGig(cache, gig.id);
    } catch (error) {
      if (error.response?.status === 409) await invalidateGig(cache, gig.id);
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
    <section className="space-y-4 border-t border-line pt-6">
      <div className="actions justify-between">
        <h2>Received bids</h2>
        {canBid && bids.length > 1 && <select className="field" aria-label="Sort proposals" value={sort} onChange={event => setSort(event.target.value)}>
          <option value="recent">Newest first</option>
          <option value="price">Lowest price first</option>
        </select>}
      </div>
      {bidsLoading ? <Loading>Loading bids…</Loading> : error ? <Notice retry={() => refetch()}>Could not load bids.</Notice> :
        !bids.length ? <Empty title="No bids yet">Proposals will appear here as freelancers respond.</Empty> :
        <>
          {canBid && bids.length > 1 && <div className="actions justify-between">
            <p className="text-muted">{comparing ? 'Comparing two proposals' : selected.length ? 'Choose one more proposal to compare.' : 'Select two proposals to compare.'}</p>
            {!!selected.length && <Button size="sm" variant="secondary" onClick={() => setSelection([])}>{comparing ? 'Show all bids' : 'Clear selection'}</Button>}
          </div>}
          <div className={comparing ? 'grid gap-3 sm:grid-cols-2 items-start' : 'list'}>
            {(comparing ? ordered.filter(bid => selected.includes(bid)) : ordered).map(bid => {
              const name = bid.contactName || bid.freelancer?.name || bid.freelancerName || 'Freelancer';
              const pending = canBid && bid.status === 'pending';
              const checked = selected.includes(bid);
              return <article key={bid.id} className="row">
                <div className="actions justify-between">
                  <h3>{name}</h3>
                  <span className="status" data-status={bid.status}>{bid.status}</span>
                </div>
                <div>
                  <strong className="money">${bid.price.toLocaleString('en-US')}</strong>
                  <BudgetDifference bid={bid} gig={gig} />
                </div>
                <p className="whitespace-pre-wrap">{bid.message}</p>
                {bid.profilePreview ? <ProfilePreview profile={bid.profilePreview} expanded={comparing} /> :
                  <p className="hint">No profile attached</p>}
                {(bid.contactEmail || bid.contactPhone) && <p className="hint">{[bid.contactEmail, bid.contactPhone].filter(Boolean).join(' · ')}</p>}
                <div className="actions justify-between border-t border-line pt-3">
                  {pending && bids.length > 1 && <label className="flex items-center gap-2 min-h-11 cursor-pointer text-brand">
                    <input type="checkbox" className="size-4 accent-brand" aria-label={'Compare ' + name} checked={checked}
                      onChange={() => toggleComparison(bid)} />
                    Compare
                  </label>}
                  {bid.freelancer?.id && <Link className="inline-link py-2" to={`/messages?user=${bid.freelancer.id}&gig=${gig.id}`}>Message</Link>}
                  {pending && <Button onClick={() => setTarget(bid)} disabled={hiringId !== null}>
                    {hiringId === bid.id ? 'Hiring…' : 'Hire'}
                  </Button>}
                </div>
              </article>;
            })}
          </div>
        </>}
      {target && canBid && <Dialog label="Confirm hire" onDismiss={() => setTarget(null)}>
        <Confirm title="Confirm hire" label="Confirm hire" variant="primary" onCancel={() => setTarget(null)} onConfirm={() => handleHire(target)}>
          <span className="block mb-4 font-semibold">{gig.title}</span>
          Hire {target.contactName || target.freelancer?.name || target.freelancerName || 'this freelancer'} for ${target.price.toLocaleString('en-US')}?
          <BudgetDifference bid={target} gig={gig} />
          <span className="block mt-4">This assigns the gig and rejects all other pending bids.</span>
        </Confirm>
      </Dialog>}
    </section>
  );
}

function BudgetDifference({ bid, gig }) {
  const delta = bid.price - gig.budget;
  return <span className={'block text-sm ' + (delta > 0 ? 'text-amber-200' : 'text-muted')}>
    {delta === 0 ? 'Matches your budget' : `$${Math.abs(delta).toLocaleString('en-US')} ${delta > 0 ? 'over' : 'under'} budget`}
  </span>;
}

function portfolioLink(value) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url : null;
  } catch {
    return null;
  }
}

function ProfilePreview({ profile, expanded }) {
  return <details className="border-t border-line" open={expanded}>
    <summary className="text-brand font-semibold py-3">Profile &amp; portfolio ({profile.portfolio?.length || 0})</summary>
    <div className="space-y-3">
      {profile.bio && <p className="whitespace-pre-wrap text-muted">{profile.bio}</p>}
      {!!profile.skills?.length && <ul className="actions">{profile.skills.map((skill, index) =>
        <li key={index} className="skill-tag">{skill}</li>)}</ul>}
      {profile.portfolio?.length ? profile.portfolio.map((item, index) => {
        const link = portfolioLink(item.url);
        return <div key={index} className="border-l-2 border-brand/50 pl-3">
          <p className="font-semibold">{item.title || 'Work sample'}</p>
          {item.description && <p className="text-muted">{item.description}</p>}
          {link && <a className="inline-link inline-flex max-w-full gap-1 items-center py-2" href={link.href} rel="noopener noreferrer" target="_blank">
            <span className="truncate">{link.hostname}</span><ExternalLink size={15} className="shrink-0" />
          </a>}
        </div>;
      }) : <p className="hint">No work samples attached.</p>}
    </div>
  </details>;
}
