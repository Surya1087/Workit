import { Link } from 'react-router-dom';
import { Bookmark, ArrowUpRight, CalendarDays } from 'lucide-react';
import Button from '../ui/Button';

export default function GigCard({ from, gig, saved, saveDisabled, onSave, actions }) {
  const Heading = from || actions ? 'h2' : 'h3';
  const id = gig.id || gig._id;
  const name = gig.owner?.name || 'Anonymous';
  const date = new Date(gig.createdAt);
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase();
  const budget = '$' + gig.budget.toLocaleString('en-US');
  return (
    <article className="row gig">
      <div className="min-w-0">
        <div className="flex items-center gap-x-4 gap-y-1 flex-wrap">
          <Heading className="max-sm:w-full text-lg sm:text-xl"><Link state={{ from }} to={`/gigs/${id}`} className="row-link">{gig.title}</Link></Heading>
          <span className="money sm:hidden">{budget}</span>
          <span className="status" data-status={gig.status}>{gig.status}</span>
        </div>
        {gig.category && <p className="text-brand text-sm font-semibold mt-2">{gig.category}</p>}
        <p className="mt-2 text-muted line-clamp-2 max-w-[68ch] leading-snug">{gig.description}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 hint">
          {!actions && <span className="inline-flex items-center gap-2 min-w-0 max-w-full">
            <span aria-hidden="true" className="owner-mark">{initials}</span>
            <span className="truncate">{name}</span>
          </span>}
          {!isNaN(date) && <time className="inline-flex items-center gap-1.5" dateTime={date.toISOString()}><CalendarDays size={14} />{date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</time>}
        </div>
      </div>
      <div className="gig-budget hidden sm:block"><span className="hint">Budget</span><div className="money">{budget}</div></div>
      {!actions && !onSave && <span className="open-gig" aria-hidden="true"><ArrowUpRight size={20} /></span>}
      {onSave && <Button variant="ghost" size="icon" disabled={saveDisabled} aria-pressed={saved} aria-label={`Save gig: ${gig.title}`}
        onClick={() => onSave(id)} className="bookmark relative max-sm:-mr-2 max-sm:-mt-2 max-sm:col-start-2 max-sm:row-start-1">
        <Bookmark size={21} className={saved ? 'text-brand fill-current' : ''} />
      </Button>}
      {actions && <div className="relative actions max-sm:col-span-full">{actions}</div>}
    </article>
  );
}
