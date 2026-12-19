import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, MessageSquare } from 'lucide-react';
import { keys } from '../services/queries';
import { useApiClient } from '../hooks/useApiClient';
import { validationMessage } from '../services/validationMessage';
import { Loading, Notice } from '../components/ui/Feedback';
import Button from '../components/ui/Button';
import MilestonesPanel from '../components/domain/MilestonesPanel';
import ReceivedBids from '../features/gigs/ReceivedBids';
import Proposal from '../features/gigs/Proposal';

export default function GigDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { client } = useApiClient();
  const { data: gig, isPending, error, refetch } = useQuery({
    queryKey: keys.gig(id),
    queryFn: async ({ signal }) => (await client.get(`/gigs/${id}`, { signal })).data.data,
  });

  if (isPending) return <Loading>Loading gig…</Loading>;
  if (error || !gig) return <Notice retry={() => refetch()}>{validationMessage(error, 'Could not load gig.')}</Notice>;

  const isOwner = gig.isOwner;
  const handleMessageOwner = () => {
    if (!gig?.ownerId) return;
    navigate(`/messages?user=${gig.ownerId}`);
  };

  return (
    <div className="max-w-5xl mx-auto">
      <Link to="/gigs" className="inline-flex items-center gap-1 text-muted hover:text-ink mb-6"><ChevronLeft size={18} />Browse gigs</Link>
      <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-x-12">
        <section className="min-w-0">
          <div className="actions mb-3">
            <span className="status" data-status={gig.status}>{gig.status}</span>
            <span className="hint">{isOwner ? 'Your gig' : gig.owner?.name}</span>
          </div>
          <h1>{gig.title}</h1>
          <p className="whitespace-pre-wrap mt-4 text-lg leading-relaxed text-slate-300">{gig.description}</p>
        </section>
        <aside className="project-note panel inset lg:row-span-2 lg:self-start lg:sticky lg:top-24 space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-2 lg:block">
            <p className="text-slate-200">Project budget</p>
            <p className="font-display text-2xl lg:text-3xl font-bold">${gig.budget.toLocaleString('en-US')}</p>
          </div>
          {gig.highestBidder && <p className="text-muted">Lowest bid <strong className="text-ink">${gig.highestBidder.price.toLocaleString('en-US')}</strong></p>}
          {!isOwner && <Button className="w-full" variant="secondary" onClick={handleMessageOwner}>
            <MessageSquare size={17} />Message owner
          </Button>}
        </aside>
        <div className="min-w-0 space-y-6">
          {isOwner ? <ReceivedBids gig={gig} /> : <Proposal gig={gig} />}
          {isOwner && gig.status === 'assigned' && <MilestonesPanel gigId={id} isOwner isParticipant />}
        </div>
      </div>
    </div>
  );
}
