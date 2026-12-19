import { useDraft } from '../../hooks/useDraft';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../hooks/useApiClient';
import { useToast } from '../../hooks/useToast';
import { validationMessage } from '../../services/validationMessage';
import Button from '../../components/ui/Button';
import { Link } from 'react-router-dom';
import { useAuth } from '@clerk/clerk-react';
import { keys } from '../../services/queries';
import { authPath } from '../../services/authPath';
import { Loading, Notice } from '../../components/ui/Feedback';
import MilestonesPanel from '../../components/domain/MilestonesPanel';
import Input from '../../components/ui/Input';
import Textarea from '../../components/ui/Textarea';

export default function Proposal({ gig }) {
  const { client } = useApiClient();
  const { isSignedIn } = useAuth();
  const { id } = gig;
  const query = useQuery({
    queryKey: keys.proposal(id),
    enabled: isSignedIn,
    queryFn: async ({ signal }) => {
      try {
        return (await client.get(`/bids/my/${id}`, { signal })).data.data;
      } catch (error) {
        if (error.response?.status === 404) return null;
        throw error;
      }
    },
  });

  if (isSignedIn && query.isPending) return <Loading>Loading proposal…</Loading>;
  if (query.isError) return <Notice retry={() => query.refetch()}>Could not load your proposal.</Notice>;
  if (query.data?.status === 'hired') return <>
    <Notice success>You’ve been hired. Message the owner to agree on next steps.</Notice>
    <MilestonesPanel gigId={id} isOwner={false} isParticipant />
  </>;
  if (gig.status !== 'open') return <p className="text-muted">{query.data ? 'Your proposal was not selected.' : 'This gig is no longer accepting proposals.'}</p>;
  if (!isSignedIn) return <section className="panel inset space-y-3">
    <h2>Send a proposal</h2>
    <p className="text-muted">Describe your approach and quote a price in USD. You can include your portfolio and choose which contact details to share.</p>
    <Button as={Link} to={authPath('/login', `/gigs/${id}`)}>Sign in to bid</Button>
  </section>;
  return <ProposalForm gig={gig} userBid={query.data} />;
}

function ProposalForm({ gig, userBid }) {
  const id = gig.id;
  const { client } = useApiClient();
  const notify = useToast();
  const cache = useQueryClient();
  const [draft, saveDraft] = useDraft('proposal:' + id);
  const [message, setMessage] = useState(draft.message ?? userBid?.message ?? '');
  const [price, setPrice] = useState(draft.price ?? userBid?.price?.toString() ?? '');
  const [contactName, setContactName] = useState(userBid?.contactName ?? '');
  const [contactEmail, setContactEmail] = useState(userBid?.contactEmail ?? '');
  const [contactPhone, setContactPhone] = useState(userBid?.contactPhone ?? '');
  const [shareProfile, setShareProfile] = useState(userBid?.shareProfile ?? false);
  const [bidError, setBidError] = useState(null);
  const [bidLoading, setBidLoading] = useState(false);

  const handleBidSubmit = async (e) => {
    e.preventDefault();
    if (!client || !id) return;

    if (!message.trim()) {
      setBidError('Message is required');
      return;
    }
    if (message.trim().length < 10) {
      setBidError('Message must be at least 10 characters');
      return;
    }
    if (price === '' || Number.isNaN(Number(price))) {
      setBidError('Price is required');
      return;
    }
    if (Number(price) <= 0) {
      setBidError('Price must be positive');
      return;
    }

    setBidLoading(true);
    setBidError(null);
    try {
      const payload = {
        message: message.trim(),
        price: Number(price),
        gigId: id,
        shareProfile,
        contactName: contactName.trim(),
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
      };
      const response = userBid
        ? await client.put(`/bids/${userBid.id}`, payload)
        : await client.post('/bids', payload);
      saveDraft(null);
      cache.setQueryData(keys.proposal(id), response.data.data);
      cache.invalidateQueries({ queryKey: keys.bids });
      cache.invalidateQueries({ queryKey: keys.gig(id), exact: true });
      notify({
        type: 'success',
        title: userBid ? 'Proposal updated' : 'Proposal submitted',
        message: userBid ? 'Your proposal has been updated.' : 'Your proposal has been submitted.',
      });
    } catch (err) {
      setBidError(validationMessage(err, 'Could not save your proposal. Please try again.'));
    } finally {
      setBidLoading(false);
    }
  };

  return (
    <form onChange={e => {
      const { name, value } = e.target;
      if (name === 'price' || name === 'message') saveDraft({ message, price, [name]: value });
    }} onSubmit={handleBidSubmit} className="panel inset form-stack">
      <h2>{userBid ? 'Edit your proposal' : 'Submit your proposal'}</h2>
      <div>
        <label htmlFor="message">Proposal</label>
        <Textarea id="message" name="message" rows={5} required minLength={10} maxLength={2000} value={message}
          disabled={bidLoading} onChange={e => setMessage(e.target.value)} placeholder="How would you approach this project? Include your timeline and relevant experience." />
        <p className="hint mt-1 text-right">{message.length}/2000</p>
      </div>
      <div>
        <label htmlFor="price">Your bid (USD)</label>
        <Input id="price" name="price" type="number" min="1" max="1000000" required value={price} disabled={bidLoading} onChange={e => setPrice(e.target.value)} />
        {Number(price) > gig.budget && <p className="text-amber-200 text-sm mt-2">Your bid is ${(Number(price) - gig.budget).toLocaleString()} above the budget.</p>}
      </div>
      {draft.message !== undefined && <div className="actions justify-between">
        <p className="hint">Proposal text and price kept in this tab.</p>
        <Button variant="ghost" onClick={() => {
          setMessage(userBid?.message ?? ''); setPrice(userBid?.price?.toString() ?? ''); saveDraft(null);
        }} disabled={bidLoading}>Discard draft</Button>
      </div>}
      <div className="border-y border-line py-4">
        <label className="cursor-pointer" htmlFor="shareProfile">
          <input type="checkbox" id="shareProfile" className="size-4 mr-2 align-middle accent-brand"
            checked={shareProfile} disabled={bidLoading} onChange={e => setShareProfile(e.target.checked)} />
          Include my profile and portfolio
        </label>
        <p className="hint">When you save, the client receives a copy of your current bio, skills and portfolio. Uncheck and update to remove the copy from this proposal.</p>
        <Link className="inline-link inline-block mt-2" to="/profile" target="_blank" rel="noopener">Review my profile in a new tab</Link>
      </div>
      <fieldset className="min-w-0 grid gap-4 sm:grid-cols-2" disabled={bidLoading}>
        <legend className="mb-4">Contact details <span className="hint font-normal">(optional)</span></legend>
        <p className="hint sm:col-span-2">The client sees your profile name and any details you enter below. Leave email and phone blank to keep them private.</p>
        <div className="sm:col-span-2">
          <label htmlFor="contactName">Full name</label>
          <Input id="contactName" name="contactName" maxLength={100} value={contactName} onChange={e => setContactName(e.target.value)} />
        </div>
        <div>
          <label htmlFor="contactEmail">Email</label>
          <Input id="contactEmail" name="contactEmail" type="email" value={contactEmail} onChange={e => setContactEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="contactPhone">Phone</label>
          <Input id="contactPhone" name="contactPhone" type="tel" maxLength={20} value={contactPhone} onChange={e => setContactPhone(e.target.value)} />
        </div>
      </fieldset>
      {bidError && <Notice>{bidError}</Notice>}
      <Button type="submit" disabled={bidLoading}>{bidLoading ? 'Saving…' : userBid ? 'Update proposal' : 'Submit proposal'}</Button>
    </form>
  );
}
