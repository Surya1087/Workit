import { useEffect, useState } from 'react';
import { useApiClient } from '../../hooks/useApiClient';
import { getApiErrorMessage } from '../../utils/apiError';

const statusLabels = {
  planned: 'Planned',
  in_progress: 'In progress',
  submitted: 'Submitted',
  changes_requested: 'Changes requested',
  approved: 'Approved',
};

const MilestonesPanel = ({ gigId, isOwner, isParticipant }) => {
  const { client } = useApiClient();
  const [milestones, setMilestones] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', amount: '', dueDate: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!client || !gigId || !isParticipant) {
      return undefined;
    }
    let active = true;
    const load = async () => {
      try {
        const response = await client.get(`/gigs/${gigId}/milestones`);
        if (active) setMilestones(Array.isArray(response?.data?.data) ? response.data.data : []);
      } catch (loadError) {
        if (active) setError(getApiErrorMessage(loadError, 'Failed to load milestones'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [client, gigId, isParticipant]);

  if (!isParticipant) return null;

  const createMilestone = async (event) => {
    event.preventDefault();
    if (!form.title.trim() || form.amount === '') return;
    try {
      const response = await client.post(`/gigs/${gigId}/milestones`, {
        ...form,
        amount: Number(form.amount),
      });
      setMilestones((current) => [...current, response.data.data]);
      setForm({ title: '', description: '', amount: '', dueDate: '' });
      setError(null);
    } catch (createError) {
      setError(getApiErrorMessage(createError, 'Failed to create milestone'));
    }
  };

  const updateStatus = async (milestoneId, status) => {
    try {
      const response = await client.patch(`/milestones/${milestoneId}`, { status });
      setError(null);
      setMilestones((current) => current.map((item) => item._id === milestoneId ? response.data.data : item));
    } catch (updateError) {
      setError(getApiErrorMessage(updateError, 'Failed to update milestone'));
    }
  };

  return (
    <section className="panel inset space-y-5">
      <div>
        <h2 className="font-display">Project milestones</h2>
        <p className="mt-2 text-sm text-muted">Break the project into clear deliverables and track progress together.</p>
      </div>

      {error && <div role="alert" className="rounded-xl border border-rose-800 bg-rose-900/30 p-3 text-sm text-rose-200">{error}</div>}

      {isOwner && (
        <form onSubmit={createMilestone} className="grid gap-3 rounded-xl border border-line bg-canvas p-4 md:grid-cols-2">
          <input aria-label="Milestone title" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} minLength={3} maxLength={150} placeholder="Milestone title" required className="field" />
          <input aria-label="Amount" value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))} placeholder="Amount" type="number" max="1000000" min="0" step="0.01" required className="field" />
          <textarea aria-label="Description" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} maxLength={1000} placeholder="Description" rows={3} className="field md:col-span-2" />
          <input aria-label="Due date" value={form.dueDate} onChange={(event) => setForm((current) => ({ ...current, dueDate: event.target.value }))} type="date" className="field" />
          <button type="submit" className="btn btn-sm btn-primary">Add milestone</button>
        </form>
      )}

      {loading ? <p className="text-sm text-muted">Loading milestones...</p> : milestones.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-700 p-5 text-sm text-muted">No milestones yet.</p>
      ) : (
        <div className="space-y-3">
          {milestones.map((milestone) => (
            <div key={milestone._id} className="rounded-xl border border-line bg-canvas p-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <h3 className="font-semibold text-ink">{milestone.title}</h3>
                  <p className="mt-1 text-sm text-muted">{milestone.description || 'No description provided.'}</p>
                  {milestone.dueDate && <p className="hint">Due {milestone.dueDate.slice(0, 10)}</p>}
                </div>
                <div className="text-left md:text-right">
                  <p className="font-semibold text-ink">${Number(milestone.amount).toLocaleString()}</p>
                  <p className="text-xs text-muted">{statusLabels[milestone.status] || milestone.status}</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {!isOwner && ['planned', 'changes_requested'].includes(milestone.status) && <button type="button" onClick={() => updateStatus(milestone._id, 'in_progress')} className="btn btn-sm btn-secondary">Start</button>}
                {!isOwner && milestone.status === 'in_progress' && <button type="button" onClick={() => updateStatus(milestone._id, 'submitted')} className="btn btn-sm btn-primary">Submit for review</button>}
                {isOwner && milestone.status === 'submitted' && <><button type="button" onClick={() => updateStatus(milestone._id, 'approved')} className="btn btn-sm btn-primary">Approve</button><button type="button" onClick={() => updateStatus(milestone._id, 'changes_requested')} className="btn btn-sm btn-secondary">Request changes</button></>}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default MilestonesPanel;
