import { useEffect, useState } from 'react';
import { Notice } from '../components/ui/Feedback';
import { useApiClient } from '../hooks/useApiClient';
import { getApiErrorMessage } from '../utils/apiError';

const emptyPortfolioItem = { title: '', description: '', url: '' };

const Profile = () => {
  const { client } = useApiClient();
  const [form, setForm] = useState({
    bio: '',
    skills: '',
    avatarUrl: '',
    availability: 'available',
    timezone: 'UTC',
  });
  const [portfolio, setPortfolio] = useState([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    if (!client) return undefined;
    let active = true;

    const loadProfile = async () => {
      try {
        const response = await client.get('/users/me/profile');
        if (!active) return;
        const profile = response?.data?.data || {};
        setForm({
          bio: profile.bio || '',
          skills: Array.isArray(profile.skills) ? profile.skills.join(', ') : '',
          avatarUrl: profile.avatarUrl || '',
          availability: profile.availability || 'available',
          timezone: profile.timezone || 'UTC',
        });
        setPortfolio(Array.isArray(profile.portfolio) ? profile.portfolio : []);
      } catch (loadError) {
        if (active) {
          setLoadFailed(true);
          setError(getApiErrorMessage(loadError, 'Failed to load your profile'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProfile();
    return () => {
      active = false;
    };
  }, [client]);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const updatePortfolioItem = (index, field, value) => {
    setPortfolio((current) => current.map((item, itemIndex) => (
      itemIndex === index ? { ...item, [field]: value } : item
    )));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!client) return;

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      await client.patch('/users/me/profile', {
        ...form,
        skills: form.skills.split(',').map((skill) => skill.trim()).filter(Boolean),
        portfolio: portfolio
          .map((item) => ({
            title: item.title?.trim() || '',
            description: item.description?.trim() || '',
            url: item.url?.trim() || '',
          }))
          .filter((item) => item.title || item.description || item.url),
      });
      setSuccess('Profile saved successfully.');
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, 'Failed to save your profile'));
    } finally {
      setSaving(false);
    }
  };

  if (loadFailed) return <Notice retry={() => window.location.reload()}>{error}</Notice>;
  if (!client || loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <p className="text-sm font-medium text-muted">Loading profile...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-7">
      <div>
        <p className="hint">Your freelancer profile</p>
        <h1 className="mt-2">Profile & portfolio</h1>
        <p className="mt-3 max-w-2xl leading-7 text-muted">
          Help clients and freelancers understand who you are before starting a project.
        </p>
      </div>

      {error && <div role="alert" className="rounded-2xl border border-rose-300/15 bg-rose-300/10 p-4 text-sm text-rose-100">{error}</div>}
      {success && <div role="status" className="rounded-2xl border border-emerald-300/15 bg-emerald-300/10 p-4 text-sm text-emerald-100">{success}</div>}

      <form onSubmit={handleSubmit} className="panel inset form-stack">
        <div className="space-y-2">
          <label htmlFor="bio" className="text-sm font-semibold text-ink">Bio</label>
          <textarea
            id="bio"
            value={form.bio}
            onChange={(event) => updateField('bio', event.target.value)}
            maxLength={1000}
            rows={5}
            placeholder="Tell people about your experience and the work you do."
             className="field"
          />
          <p className="text-xs text-muted">{form.bio.length}/1000</p>
        </div>

        <div className="space-y-2">
          <label htmlFor="skills" className="text-sm font-semibold text-ink">Skills</label>
          <input
            id="skills"
            value={form.skills}
            onChange={(event) => updateField('skills', event.target.value)}
            placeholder="React, Node.js, UI design"
             className="field"
          />
          <p className="text-xs text-muted">Separate skills with commas.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="availability" className="text-sm font-semibold text-ink">Availability</label>
            <select
              id="availability"
              value={form.availability}
              onChange={(event) => updateField('availability', event.target.value)}
               className="field"
            >
              <option value="available">Available</option>
              <option value="busy">Busy</option>
              <option value="unavailable">Unavailable</option>
            </select>
          </div>
          <div className="space-y-2">
            <label htmlFor="timezone" className="text-sm font-semibold text-ink">Timezone</label>
            <input
              id="timezone"
              value={form.timezone}
              onChange={(event) => updateField('timezone', event.target.value)}
              placeholder="Asia/Calcutta"
               className="field"
            />
          </div>
        </div>

        <div className="space-y-4 border-t border-line pt-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-ink">Portfolio</h2>
              <p className="text-sm text-muted">Add a few examples of your work.</p>
            </div>
            <button
              type="button"
              onClick={() => setPortfolio((current) => [...current, { ...emptyPortfolioItem }])}
              className="btn btn-secondary btn-sm shrink-0"
            >
              Add item
            </button>
          </div>

          {portfolio.length === 0 && <p className="rounded-xl border border-dashed border-zinc-700 p-4 text-sm text-muted">No portfolio items yet.</p>}

          {portfolio.map((item, index) => (
            <div key={index} className="space-y-3 rounded-xl border border-line bg-canvas p-4">
              <div className="flex justify-between gap-4">
                <h3 className="text-sm font-semibold text-ink">Portfolio item {index + 1}</h3>
                <button
                  type="button"
                  onClick={() => setPortfolio((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                  className="text-sm text-rose-300 hover:text-rose-200"
                >
                  Remove
                </button>
              </div>
              <label className="block">Project title
                <input
                  value={item.title || ''}
                  onChange={(event) => updatePortfolioItem(index, 'title', event.target.value)}
                  maxLength={120}
                  className="field mt-1 font-normal"
                />
              </label>
              <label className="block">What did you build?
                <textarea
                  value={item.description || ''}
                  onChange={(event) => updatePortfolioItem(index, 'description', event.target.value)}
                  maxLength={500}
                  rows={3}
                  className="field mt-1 font-normal"
                />
              </label>
              <label className="block">Project URL
                <input
                  value={item.url || ''}
                  onChange={(event) => updatePortfolioItem(index, 'url', event.target.value)}
                  maxLength={500} placeholder="https://example.com"
                  type="url"
                  className="field mt-1 font-normal"
                />
              </label>
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={saving}
           className="btn btn-primary w-full"
        >
          {saving ? 'Saving profile...' : 'Save profile'}
        </button>
      </form>
    </div>
  );
};

export default Profile;
