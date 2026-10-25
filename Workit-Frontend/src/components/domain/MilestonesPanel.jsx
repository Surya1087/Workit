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
      setMilestones((current) => current.map((item) => item._id === milestoneId ? response.data.data : item));
    } catch (updateError) {
      setError(getApiErrorMessage(updateError, 'Failed to update milestone'));
    }
  };

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Project milestones</h2>
        <p className="mt-2 text-sm text-zinc-400">Break the project into clear deliverables and track progress together.</p>
      </div>

      {error && <div className="rounded-xl border border-rose-800 bg-rose-900/30 p-3 text-sm text-rose-200">{error}</div>}

      {isOwner && (
        <form onSubmit={createMilestone} className="grid gap-3 rounded-xl border border-zinc-800 bg-zinc-950/40 p-4 md:grid-cols-2">
          <input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} placeholder="Milestone title" required className="rounded-lg border border-zinc-700 bg-zinc-800/50 px-3 py-2 text-sm text-white" />
          <input value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))} placeholder="Amount" type="number" min="0" step="0.01" required className="rounded-lg border border-zinc-700 bg-zinc-800/50 px-3 py-2 text-sm text-white" />
          <textarea value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} placeholder="Description" rows={3} className="rounded-lg border border-zinc-700 bg-zinc-800/50 px-3 py-2 text-sm text-white md:col-span-2" />
          <input value={form.dueDate} onChange={(event) => setForm((current) => ({ ...current, dueDate: event.target.value }))} type="date" className="rounded-lg border border-zinc-700 bg-zinc-800/50 px-3 py-2 text-sm text-white" />
          <button type="submit" className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-zinc-200">Add milestone</button>
        </form>
      )}

      {loading ? <p className="text-sm text-zinc-400">Loading milestones...</p> : milestones.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-700 p-5 text-sm text-zinc-500">No milestones yet.</p>
      ) : (
        <div className="space-y-3">
          {milestones.map((milestone) => (
            <div key={milestone._id} className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <h3 className="font-semibold text-white">{milestone.title}</h3>
                  <p className="mt-1 text-sm text-zinc-400">{milestone.description || 'No description provided.'}</p>
                </div>
                <div className="text-left md:text-right">
                  <p className="font-semibold text-white">${Number(milestone.amount).toLocaleString()}</p>
                  <p className="text-xs text-zinc-500">{statusLabels[milestone.status] || milestone.status}</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {!isOwner && milestone.status === 'planned' && <button type="button" onClick={() => updateStatus(milestone._id, 'in_progress')} className="rounded-lg bg-zinc-800 px-3 py-2 text-xs text-zinc-200 hover:bg-zinc-700">Start</button>}
                {!isOwner && milestone.status === 'in_progress' && <button type="button" onClick={() => updateStatus(milestone._id, 'submitted')} className="rounded-lg bg-white px-3 py-2 text-xs text-zinc-950 hover:bg-zinc-200">Submit for review</button>}
                {isOwner && milestone.status === 'submitted' && <><button type="button" onClick={() => updateStatus(milestone._id, 'approved')} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs text-white hover:bg-emerald-700">Approve</button><button type="button" onClick={() => updateStatus(milestone._id, 'changes_requested')} className="rounded-lg bg-amber-700 px-3 py-2 text-xs text-white hover:bg-amber-800">Request changes</button></>}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default MilestonesPanel;
