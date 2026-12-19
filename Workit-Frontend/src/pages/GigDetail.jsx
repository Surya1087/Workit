import { useEffect } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bookmark, ChevronLeft, MessageSquare, Check } from 'lucide-react';
import { useSavedGigs } from '../hooks/useSavedGigs';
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
  const { isSignedIn } = useAuth();
  const from = useLocation().state?.from;
  const back = typeof from === 'string' && /^\/(gigs|saved-gigs)(\?|$)/.test(from) ? from : '/gigs';
  const { client } = useApiClient();
  const { data: gig, isPending, error, refetch } = useQuery({
    queryKey: keys.gig(id),
    queryFn: async ({ signal }) => (await client.get(`/gigs/${id}`, { signal })).data.data,
  });

  useEffect(() => {
    document.title = gig?.title ? `${gig.title} | Workit` : 'Gig details | Workit';
  }, [gig?.title]);

  if (isPending) return <Loading>Loading gig…</Loading>;
  if (error || !gig) return <Notice retry={() => refetch()}>{validationMessage(error, 'Could not load gig.')}</Notice>;

  const isOwner = gig.isOwner;
  const date = new Date(gig.createdAt);
  const facts = [['Delivery', gig.timeline], ['Experience', gig.experience]].filter(([, value]) => value);

  return (
    <div className="mx-auto max-w-6xl">
      <Link to={back} className="inline-flex items-center gap-1 min-h-11 text-muted hover:text-ink mb-3">
        <ChevronLeft size={18} />{back.startsWith('/saved-gigs') ? 'Saved gigs' : 'Browse gigs'}
      </Link>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-12">
        <header className="min-w-0">
          <div className="actions mb-4">
            <span className="status" data-status={gig.status}>{gig.status}</span>
            {gig.category && <p className="text-brand font-semibold">{gig.category}</p>}
            {!isNaN(date) && <time className="hint" dateTime={date.toISOString()}>Posted {date.toLocaleDateString(undefined, { dateStyle: 'medium' })}</time>}
          </div>
          <h1 className="text-balance">{gig.title}</h1>
        </header>
        <aside className="project-note panel inset min-w-0 self-start lg:row-span-2 lg:sticky lg:top-24">
          <p className="text-slate-200">Project budget</p>
          <p className="font-display text-3xl font-bold tracking-tight mt-1">${gig.budget.toLocaleString('en-US')} <span className="hint">USD</span></p>
          {Number.isInteger(gig.proposalCount) && <p className="text-muted mt-2">{gig.proposalCount} {gig.proposalCount === 1 ? 'proposal' : 'proposals'}</p>}
          {isOwner ? <p className="text-brand mt-4">Your gig</p> : <>
            {gig.owner && <div className="mt-5 border-t border-white/15 pt-4">
              <h2 className="hint font-sans tracking-normal">About the client</h2>
              <p className="text-xl font-semibold mt-1">{gig.owner.name}</p>
              {gig.clientSince && <p className="hint">Member since {new Date(gig.clientSince).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</p>}
              {Number.isInteger(gig.clientGigCount) && <p className="hint">{gig.clientGigCount} {gig.clientGigCount === 1 ? 'gig' : 'gigs'} listed</p>}
            </div>}
            {gig.status === 'open' && <Button as="a" className="w-full mt-5" href="#proposals">
              {isSignedIn ? 'Your proposal' : 'How to bid'}
            </Button>}
            {gig.ownerId && <Button as={Link} className="w-full mt-3" variant="secondary" to={`/messages?user=${gig.ownerId}&gig=${id}`}>
              <MessageSquare size={17} />{isSignedIn ? 'Message owner' : 'Sign in to message'}
            </Button>}
            {isSignedIn && <SaveGig id={id} />}
          </>}
        </aside>
        <div className="min-w-0 space-y-8">
          <section className="border-t border-line pt-6 space-y-6">
            <div>
              <h2>Project brief</h2>
              <p className="whitespace-pre-wrap mt-3 text-lg leading-relaxed text-slate-300 max-w-[68ch]">{gig.description}</p>
            </div>
            {!!facts.length && <dl className="grid gap-4 sm:grid-cols-2 border-y border-line py-4">
              {facts.map(([label, value]) => <div key={label} className="min-w-0">
                <dt className="hint">{label}</dt><dd className="font-semibold text-lg wrap-anywhere">{value}</dd>
              </div>)}
            </dl>}
            {gig.deliverables && <div>
              <h3>Deliverables</h3>
              <ul className="space-y-2 mt-3">{gig.deliverables.split('\n').filter(line => line.trim()).map((line, index) =>
                <li key={index} className="flex gap-2"><Check className="text-brand mt-1 shrink-0" size={17}/><p>{line}</p></li>)}</ul>
            </div>}
            {!!gig.skills?.length && <div>
              <h3>Required skills</h3>
              <ul className="actions mt-3">{gig.skills.map(skill => <li className="skill-tag" key={skill}>{skill}</li>)}</ul>
            </div>}
          </section>
          <div id="proposals" tabIndex={-1}>
            {isOwner ? <ReceivedBids key={id} gig={gig} /> : <Proposal key={id} gig={gig} />}
          </div>
          {isOwner && gig.status === 'assigned' && <MilestonesPanel gigId={id} isOwner isParticipant />}
        </div>
      </div>
    </div>
  );
}

function SaveGig({ id }) {
  const saved = useSavedGigs();
  const active = saved.ids.includes(id);
  if (saved.error) return <Notice retry={() => saved.retry()}>Could not load saved gigs.</Notice>;
  return <>
    <Button className="w-full mt-2" variant="ghost" disabled={saved.busy || saved.loading}
      aria-pressed={active} onClick={() => saved.toggle(id)}>
      <Bookmark size={17} fill={active ? 'currentColor' : 'none'} />{active ? 'Saved' : 'Save gig'}
    </Button>
    {saved.failed && <Notice>Could not update saved gigs. Try again.</Notice>}
  </>;
}
