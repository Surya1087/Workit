import { useDraft } from '../../hooks/useDraft';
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
  const [draft, saveDraft] = useDraft('milestone:' + gigId);
  const form = { title: '', description: '', amount: '', dueDate: '', ...draft };
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const approved = milestones.filter(item => item.status === 'approved').length;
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
        if (active) setLoadFailed(true);
        if (active) setError(getApiErrorMessage(loadError, 'Failed to load milestones'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [client, gigId, isParticipant, attempt]);

  if (!isParticipant) return null;

  const createMilestone = async (event) => {
    event.preventDefault();
    if (busy || !form.title.trim() || form.amount === '') return;
    setBusy(true);
    try {
      const response = await client.post(`/gigs/${gigId}/milestones`, {
        ...form,
        amount: Number(form.amount),
      });
      setMilestones((current) => [...current, response.data.data]);
      saveDraft(null);
      setError(null);
    } catch (createError) {
      setError(getApiErrorMessage(createError, 'Failed to create milestone'));
    } finally { setBusy(false); }
  };

  const updateStatus = async (milestoneId, status) => {
    if (busy) return;
    setBusy(true);
    try {
      const response = await client.patch(`/milestones/${milestoneId}`, { status });
      setError(null);
      setMilestones((current) => current.map((item) => item._id === milestoneId ? response.data.data : item));
    } catch (updateError) {
      setError(getApiErrorMessage(updateError, 'Failed to update milestone'));
    } finally { setBusy(false); }
  };

  return (
    <section className="panel inset space-y-5">
      <div>
        <h2 className="font-display">Project milestones</h2>
        {milestones.length > 0 && <>
          <p className="mt-2 text-muted" role="status">{approved} of {milestones.length} approved</p>
          <progress className="w-full accent-brand h-2" aria-label="Milestones approved" value={approved} max={milestones.length} />
        </>}
      </div>

      {error && <div role="alert" className="rounded-xl border border-rose-800 bg-rose-900/30 p-3 text-sm text-rose-200">{error}</div>}

      {loadFailed && <button className="btn btn-secondary" onClick={() => { setError(null); setLoading(true); setLoadFailed(false); setAttempt(attempt + 1); }}>Retry</button>}
      {isOwner && !loading && !loadFailed && (
        <details open={!milestones.length || !!draft.title}>
          <summary className="text-brand font-semibold py-3">Plan a milestone</summary>
        <form onSubmit={createMilestone} className="grid gap-3 rounded-xl border border-line bg-canvas p-4 md:grid-cols-2">
          <label>Milestone title
            <input disabled={busy} value={form.title} onChange={(event) => saveDraft({ ...form, title: event.target.value })} minLength={3} maxLength={150} required className="field mt-1 font-normal" />
          </label>
          <label>Amount (USD)
            <input disabled={busy} value={form.amount} onChange={(event) => saveDraft({ ...form, amount: event.target.value })} type="number" max="1000000" min="0" step="0.01" required className="field mt-1 font-normal" />
          </label>
          <label className="md:col-span-2">Description
            <textarea disabled={busy} value={form.description} onChange={(event) => saveDraft({ ...form, description: event.target.value })} maxLength={1000} rows={3} className="field mt-1 font-normal" />
          </label>
          <label>Due date
            <input disabled={busy} value={form.dueDate} onChange={(event) => saveDraft({ ...form, dueDate: event.target.value })} type="date" className="field mt-1 font-normal" />
          </label>
          {Object.values(draft).some(Boolean) && <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => saveDraft(null)}>Discard draft</button>}
          <button type="submit" disabled={busy} className="btn btn-primary">Add milestone</button>
        </form>
        </details>
      )}

      {loading ? <p className="text-sm text-muted">Loading milestones...</p> : loadFailed ? null : milestones.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-700 p-5 text-sm text-muted">No milestones yet.</p>
      ) : (
        <div className="space-y-3">
          {milestones.map((milestone, index) => (
            <div key={milestone._id} className="rounded-xl border border-line bg-canvas p-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <h3 className="font-semibold text-ink"><span className="text-brand mr-2">{index + 1}.</span>{milestone.title}</h3>
                  {milestone.description && <p className="mt-1 text-sm text-muted whitespace-pre-wrap">{milestone.description}</p>}
                  {milestone.dueDate && <p className="hint">Due <time dateTime={milestone.dueDate}>{new Date(milestone.dueDate).toLocaleDateString(undefined, {dateStyle: 'medium', timeZone: 'UTC'})}</time></p>}
                </div>
                <div className="text-left md:text-right">
                  <p className="font-semibold text-ink">${Number(milestone.amount).toLocaleString()}</p>
                  <p className="status" data-status={milestone.status}>{statusLabels[milestone.status] || milestone.status}</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {!isOwner && ['planned', 'changes_requested'].includes(milestone.status) && <button type="button" disabled={busy} onClick={() => updateStatus(milestone._id, 'in_progress')} className="btn btn-secondary">Start</button>}
                {!isOwner && milestone.status === 'in_progress' && <button type="button" disabled={busy} onClick={() => updateStatus(milestone._id, 'submitted')} className="btn btn-primary">Submit for review</button>}
                {isOwner && milestone.status === 'submitted' && <><button type="button" disabled={busy} onClick={() => updateStatus(milestone._id, 'approved')} className="btn btn-primary">Approve</button><button type="button" disabled={busy} onClick={() => updateStatus(milestone._id, 'changes_requested')} className="btn btn-secondary">Request changes</button></>}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default MilestonesPanel;
