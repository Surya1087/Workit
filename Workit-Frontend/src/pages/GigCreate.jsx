import { useQueryClient } from '@tanstack/react-query';
import { keys } from '../services/queries';
import { Notice } from '../components/ui/Feedback';
import { ClipboardList } from 'lucide-react';
import { validationMessage } from '../services/validationMessage';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Textarea from '../components/ui/Textarea';
import { useApiClient } from '../hooks/useApiClient';

const GigCreate = () => {
  const cache = useQueryClient();
  const { client } = useApiClient();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [budget, setBudget] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const validate = () => {
    if (!title.trim()) return 'Title is required';
    if (!description.trim()) return 'Description is required';
    if (budget === '' || Number.isNaN(Number(budget))) return 'Budget is required';
    if (Number(budget) <= 0) return 'Budget must be positive';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!client) return;

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        budget: Number(budget),
      };
      const response = await client.post('/gigs', payload);
      const data = response?.data;
      const gig = data?.data || data;
      const id = gig?._id || gig?.id;
      if (!id) throw new Error('Missing gig id from response');
      cache.invalidateQueries({ queryKey: keys.listings });
      navigate(`/gigs/${id}`);
    } catch (err) {
      setError(validationMessage(err, 'Could not post your gig. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="mb-6">Post a gig</h1>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_17rem] gap-8">
        <form onSubmit={handleSubmit} className="panel inset form-stack">
          <div>
            <label htmlFor="title">Gig title</label>
            <Input id="title" name="title" value={title} required minLength={3} maxLength={200} disabled={loading}
              onChange={e => setTitle(e.target.value)} placeholder="Design a booking page for a yoga studio" />
          </div>
          <div>
            <label htmlFor="description">Project description</label>
            <Textarea id="description" name="description" rows={7} value={description} required minLength={10} maxLength={5000} disabled={loading}
              aria-describedby="brief-help" onChange={e => setDescription(e.target.value)} placeholder="What do you need delivered, and when?" />
            <div className="hint mt-2 flex justify-between gap-2">
              <span id="brief-help">Include deliverables, skills and deadlines.</span><span>{description.length}/5000</span>
            </div>
          </div>
          <div>
            <label htmlFor="budget">Project budget (USD)</label>
            <Input id="budget" name="budget" type="number" required min="1" max="1000000" step="1" value={budget}
              disabled={loading} onChange={e => setBudget(e.target.value)} placeholder="500" />
          </div>
          {error && <Notice>{error}</Notice>}
          <div className="actions justify-end border-t border-line pt-5">
            <Button variant="ghost" disabled={loading} onClick={() => navigate('/gigs')}>Cancel</Button>
            <Button type="submit" disabled={loading}>{loading ? 'Publishing…' : 'Publish gig'}</Button>
          </div>
        </form>
        <aside className="project-note panel inset space-y-4 self-start">
          <ClipboardList className="text-brand" />
          <h2>Before you publish</h2>
          <p className="text-muted">Your title, description and budget will be public. Keep personal contact details out of the brief.</p>
          <p className="text-muted">Review proposals under <strong className="text-ink">Your gigs</strong>. You decide who to hire.</p>
        </aside>
      </div>
    </div>
  );
};

export default GigCreate;
