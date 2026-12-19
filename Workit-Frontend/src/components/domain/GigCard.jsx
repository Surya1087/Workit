import { Link } from 'react-router-dom';
import { Bookmark, ArrowUpRight, CalendarDays } from 'lucide-react';
import Button from '../ui/Button';

export default function GigCard({ gig, saved, saveDisabled, onSave, actions }) {
  const id = gig.id || gig._id;
  const name = gig.owner?.name || 'Anonymous';
  const date = new Date(gig.createdAt);
  const motif = Array.from(String(id)).reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % 4;
  return (
    <article className="row gig">
      <svg className={'emblem motif-' + motif} viewBox="-32 -32 64 64" aria-hidden="true">
        {motif === 0 && <path d="M0-25Q2-2 25 0Q2 2 0 25Q-2 2-25 0Q-2-2 0-25" />}
        {motif === 1 && [0, 45, 90, 135].map(angle =>
          <ellipse key={angle} rx="8" ry="23" transform={`rotate(${angle})`} />)}
        {motif === 2 && [-9, 0, 9].map(y =>
          <path key={y} transform={`translate(0 ${y})`} d="M-23 0 0-12 23 0 0 12Z" stroke="#432723" strokeWidth="2.5" />)}
        {motif === 3 && [-14, 0, 14].map(x =>
          <rect key={x} x={x - 5} y="-17" width="10" height="34" rx="5" transform="rotate(30)" />)}
      </svg>
      <div className="min-w-0">
        <div className="flex items-center gap-x-4 gap-y-1 flex-wrap">
          <h3 className="max-sm:w-full sm:text-xl"><Link to={`/gigs/${id}`} className="row-link">{gig.title}</Link></h3>
          <span className="money sm:hidden">${gig.budget.toLocaleString('en-US')}</span>
          <span className="status" data-status={gig.status}>{gig.status}</span>
        </div>
        <p className="mt-1.5 text-muted line-clamp-2 max-w-[72ch]">{gig.description}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 hint">
          {!actions && <span className="inline-flex items-center gap-2 min-w-0 max-w-full">
            <span aria-hidden="true" className="grid size-6 shrink-0 place-content-center rounded-full bg-[#2e304a] text-brand font-bold">{name[0].toUpperCase()}</span>
            <span className="truncate">{name}</span>
          </span>}
          {!isNaN(date) && <time className="inline-flex items-center gap-1.5" dateTime={date.toISOString()}><CalendarDays size={14} />{date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</time>}
        </div>
      </div>
      <div className="money hidden sm:block sm:pt-0.5">${gig.budget.toLocaleString('en-US')}</div>
      {!actions && !onSave && <span className="open-gig" aria-hidden="true"><ArrowUpRight size={20} /></span>}
      {onSave && <Button variant="ghost" size="icon" disabled={saveDisabled} aria-pressed={saved} aria-label={`Save gig: ${gig.title}`}
        onClick={() => onSave(id)} className="relative max-sm:-mr-2 max-sm:-mt-2 max-sm:col-start-2 max-sm:row-start-1">
        <Bookmark size={21} className={saved ? 'text-brand fill-current' : ''} />
      </Button>}
      {actions && <div className="relative actions max-sm:col-span-full">{actions}</div>}
    </article>
  );
}
