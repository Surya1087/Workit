import { useDraft } from '../hooks/useDraft';
import { useQueryClient } from '@tanstack/react-query';
import { keys } from '../services/queries';
import { Notice } from '../components/ui/Feedback';
import { ClipboardList } from 'lucide-react';
import { validationMessage } from '../services/validationMessage';
import { useState } from 'react';
import { specialties } from '../services/specialties';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Textarea from '../components/ui/Textarea';
import { useApiClient } from '../hooks/useApiClient';

const GigCreate = () => {
  const cache = useQueryClient();
  const { client } = useApiClient();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const category = specialties.find(label => label === params.get('category'));

  const [draft, saveDraft] = useDraft('gig');
  const [title, setTitle] = useState(draft.title || '');
  const [description, setDescription] = useState(draft.description || '');
  const [budget, setBudget] = useState(draft.budget || '');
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

    const fields = new FormData(e.currentTarget);
    const skills = [...new Set(fields.get('skills').split(',').map(value => value.trim()).filter(Boolean))];
    if (skills.length > 10 || skills.some(skill => skill.length > 50)) {
      setError('Add up to 10 skills of 50 characters each.');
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
      for (const field of ['category', 'timeline', 'experience', 'deliverables']) {
        const value = fields.get(field).trim();
        if (value) payload[field] = value;
      }
      if (skills.length) payload.skills = skills;
      const response = await client.post('/gigs', payload);
      const data = response?.data;
      const gig = data?.data || data;
      const id = gig?._id || gig?.id;
      if (!id) throw new Error('Missing gig id from response');
      saveDraft(null);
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
        <form onChange={e => saveDraft(Object.fromEntries(new FormData(e.currentTarget)))} onSubmit={handleSubmit} className="panel inset form-stack">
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
              <span id="brief-help">Describe the project and its goals.</span><span>{description.length}/5000</span>
            </div>
          </div>
          <div>
            <label htmlFor="budget">Project budget (USD)</label>
            <Input id="budget" name="budget" type="number" required min="1" max="1000000" step="1" value={budget}
              disabled={loading} onChange={e => setBudget(e.target.value)} placeholder="500" />
          </div>
          <fieldset className="grid min-w-0 gap-4 sm:grid-cols-2" disabled={loading}>
            <legend className="mb-4 font-display text-lg">Project details <span className="hint">(optional)</span></legend>
            <div>
              <label htmlFor="category">Category</label>
              <Input id="category" name="category" defaultValue={draft.category ?? category ?? ''} maxLength={60} placeholder="Web design" />
            </div>
            <div>
              <label htmlFor="timeline">Delivery timeline</label>
              <Input id="timeline" name="timeline" defaultValue={draft.timeline || ''} maxLength={100} placeholder="3 weeks from hiring" />
            </div>
            <div>
              <label htmlFor="experience">Experience level</label>
              <select className="field w-full!" id="experience" name="experience" defaultValue={draft.experience || ''}>
                <option value="">Any level</option>
                <option>Entry level</option><option>Intermediate</option><option>Expert</option>
              </select>
            </div>
            <div>
              <label htmlFor="skills">Required skills</label>
              <Input id="skills" name="skills" defaultValue={draft.skills || ''} maxLength={520} aria-describedby="skills-help" placeholder="Figma, React" />
              <p className="hint mt-1" id="skills-help">Up to 10, separated by commas.</p>
            </div>
            <div className="sm:col-span-full">
              <label htmlFor="deliverables">Deliverables</label>
              <Textarea id="deliverables" name="deliverables" defaultValue={draft.deliverables || ''} rows={3} maxLength={1000} placeholder="List one outcome per line" />
            </div>
          </fieldset>
          {Object.values(draft).some(Boolean) && <p className="hint">Draft kept in this tab until you publish or discard it.</p>}
          {error && <Notice>{error}</Notice>}
          <div className="actions justify-end border-t border-line pt-5">
            <Button variant="ghost" disabled={loading} onClick={() => navigate('/gigs')}>Close</Button>
            {Object.values(draft).some(Boolean) && <Button variant="ghost" disabled={loading} onClick={() => {
              saveDraft(null);
              setTitle(''); setDescription(''); setBudget(''); setError(null);
              navigate('/gigs');
            }}>Discard draft</Button>}
            <Button type="submit" disabled={loading}>{loading ? 'Publishing…' : 'Publish gig'}</Button>
          </div>
        </form>
        <aside className="project-note panel inset space-y-4 self-start">
          <ClipboardList className="text-brand" />
          <h2>Before you publish</h2>
          <p className="text-muted">Your brief, budget and project details will be public. Keep personal contact details out of the brief.</p>
          <p className="text-muted">Review proposals under <strong className="text-ink">Your gigs</strong>. You decide who to hire.</p>
        </aside>
      </div>
    </div>
  );
};

export default GigCreate;
