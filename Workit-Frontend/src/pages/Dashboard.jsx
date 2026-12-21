import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, MessageSquare, ClipboardCheck, Layers, Send, Mail } from 'lucide-react';
import { useAuthUser } from '../hooks/useAuthUser';
import { useApiClient } from '../hooks/useApiClient';
import { useConversations } from '../features/messages/useInbox';
import DashboardHeader from '../components/ui/DashboardHeader';
import Button from '../components/ui/Button';
import { Empty, Notice, Loading } from '../components/ui/Feedback';

function date(value) {
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

function summarize({ projects, bids }, conversations) {
  const actions = [], deadlines = [], activity = [];
  let unread = 0;
  for (const thread of conversations) {
    const to = '/messages?user=' + encodeURIComponent(thread.userId);
    unread += thread.unreadCount || 0;
    if (thread.unreadCount) actions.push({ to, title: thread.userName, label: 'Read messages', icon: MessageSquare });
    if (thread.lastMessageTime) activity.push({ to, title: thread.userName, label: 'Conversation', time: thread.lastMessageTime });
  }
  for (const bid of bids) {
    activity.push({ to: '/gigs/' + bid.id, title: bid.title, label: 'Your bid · ' + bid.status, time: bid.updatedAt });
  }
  for (const project of projects) {
    const { title, id, proposals, milestones, role } = project;
    const to = '/gigs/' + id;
    const owner = role === 'Client';
    activity.push({ title, to, label: role + ' · ' + project.status, time: project.updatedAt });
    if (proposals) {
      actions.push({ to, title, label: 'Review ' + proposals + (proposals === 1 ? ' proposal' : ' proposals') });
      activity.push({ title, to, label: 'Proposal received', time: project.lastProposal });
    }
    if (owner && project.status === 'assigned' && !milestones.length) actions.push({ to, title, label: 'Plan milestones' });
    for (const item of milestones) {
      const row = { to, title: item.title + ' · ' + title };
      activity.push({ ...row, label: 'Milestone · ' + item.status.replaceAll('_', ' '), time: item.updatedAt });
      if (item.status === 'approved') continue;
      if (item.dueDate) deadlines.push({ ...row, time: item.dueDate });
      const label = owner ? item.status === 'submitted' && 'Review work' :
        { changes_requested: 'Revise work', planned: 'Start work', in_progress: 'Continue work' }[item.status];
      if (label) actions.unshift({ ...row, label });
    }
  }
  deadlines.sort((a,b) => new Date(a.time) - new Date(b.time));
  activity.sort((a,b) => new Date(b.time) - new Date(a.time));
  return { actions, deadlines, unread, activity: activity.slice(0, 6) };
}

function Rows({ rows }) {
  return <ul className="activity-list divide-y divide-line">
    {rows.map(({ title, label, to, time, icon: Icon }, index) => (
      <li key={index}>
        <Link className="flex items-center gap-3 py-3 hover:text-brand" to={to}>
          {Icon && <Icon size={20} className="shrink-0 text-brand" />}
          <div className="flex-1 min-w-0">
            <p className="font-semibold">{title}</p>
            <p className="hint">{label}{time && <time dateTime={time}> · {date(time)}</time>}</p>
          </div>
          <ArrowUpRight size={17} className="text-brand shrink-0" />
        </Link>
      </li>
    ))}
  </ul>;
}

export default function Dashboard() {
  const { authUser } = useAuthUser();
  const { client } = useApiClient();
  const inbox = useConversations(true);
  const overview = useQuery({
    queryKey: ['overview'], staleTime: 0,
    queryFn: async ({ signal }) => (await client.get('/gigs/overview', { signal })).data.data,
  });
  if (overview.isPending || inbox.isPending) return <Loading>Loading dashboard…</Loading>;
  if (overview.isError) return <><DashboardHeader /><Notice retry={overview.refetch}>Could not load your dashboard.</Notice></>;
  const { projects, pending } = overview.data;
  const { unread, deadlines, activity, actions } = summarize(overview.data, inbox.data || []);
  const active = projects.filter(p => p.status === 'assigned');
  const today = new Date().toLocaleDateString('sv-SE');
  const newAccount = !projects.length && !pending && !activity.length && inbox.isSuccess;
  return <>
    <DashboardHeader />
    <div className="actions justify-between mb-6 dashboard-title">
      <h1>{authUser.name ? <>Welcome, <em>{authUser.name.trim().split(' ')[0]}</em></> : 'Dashboard'}</h1>
      {!newAccount && <Button as={Link} to="/gigs/new" className="sm:hidden">Post a gig</Button>}
    </div>
    <dl className="dashboard-stats panel inset grid grid-cols-3 divide-x divide-white/15 mb-7">
      {[
        ['Active projects', active.length, active.length ? '#active' : '/dashboard/gigs', <Layers aria-hidden="true" />],
        ['Pending bids', pending, '/dashboard/bids', <Send aria-hidden="true" />],
        ['Unread messages', inbox.isSuccess ? unread : '—', '/messages', <Mail aria-hidden="true" />],
      ].map(([label, value, to, icon]) => <div className="relative px-2 sm:px-6 first:pl-0 last:pr-0 flex flex-col justify-between" key={label}>
        <dt className="text-sm sm:text-base text-slate-200">
          {icon}
          {to === '#active' ? <a className="after:absolute after:inset-0 hover:text-brand" href={to}>{label}</a> :
            <Link className="after:absolute after:inset-0 hover:text-brand" to={to}>{label}</Link>}
        </dt>
        <dd className="font-display text-3xl sm:text-4xl font-bold mt-2">{value}</dd>
      </div>)}
    </dl>
    {inbox.isError && <Notice retry={inbox.refetch}>Could not load inbox activity.</Notice>}
    {newAccount ?
      <Empty title="Start your first project" action={<div className="actions justify-center">
        <Button as={Link} to="/gigs">Browse gigs</Button>
        <Button as={Link} variant="secondary" to="/gigs/new">Post a gig</Button>
      </div>}>Send a proposal as a freelancer or post a brief to hire someone.</Empty> :
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="space-y-7 min-w-0">
        <section className="panel inset attention">
          <h2 className="flex gap-3 items-center"><ClipboardCheck className="text-brand" />Needs your attention</h2>
          {actions.length ? <Rows rows={actions} /> : <p className="mt-3 text-muted">No project actions waiting.</p>}
        </section>
        <section id="active" tabIndex={-1}>
          <h2 className="mb-4">Active projects</h2>
          {active.length ? <div className="list">{active.map(p => {
            const total = p.milestones.length;
            const approved = p.milestones.filter(m => m.status === 'approved').length;
            return <article key={p.id} className="row">
              <div className="actions justify-between"><h3><Link className="row-link" to={'/gigs/' + p.id}>{p.title}</Link></h3>
                <span className="text-brand">{p.role}</span></div>
              <p className="hint">{total ? approved + ' of ' + total + ' milestones approved' : 'Milestones not planned yet'}</p>
              {!!total && <progress className="w-full h-2 accent-brand" aria-label={p.title} max={total} value={approved} />}
            </article>;
          })}</div> : <p className="text-muted">Assigned gigs will appear here.</p>}
        </section>
      </div>
      <aside className="space-y-7 min-w-0">
        <section>
          <h2 className="flex gap-2 items-center"><CalendarDays className="text-brand" size={21} />Deadlines</h2>
          {deadlines.length ? <Rows rows={deadlines.map(item => ({ ...item, label: item.time.slice(0,10) < today ? 'Overdue' : 'Due' }))} /> :
            <p className="text-muted mt-3">No upcoming deadlines.</p>}
        </section>
        <section><h2>Recent activity</h2><Rows rows={activity} /></section>
      </aside>
    </div>}
  </>;
}
