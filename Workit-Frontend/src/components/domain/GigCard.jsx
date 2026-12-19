import { Link } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import Button from '../ui/Button';

export default function GigCard({ gig, saved, saveDisabled, onSave, actions }) {
  const id = gig.id || gig._id;
  const name = gig.owner?.name || 'Anonymous';
  const date = new Date(gig.createdAt);
  return (
    <article className="row grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_auto_auto] items-start">
      <div className="min-w-0">
        <div className="flex items-center gap-x-4 gap-y-1 flex-wrap">
          <h3 className="max-sm:w-full sm:text-xl"><Link to={`/gigs/${id}`} className="row-link">{gig.title}</Link></h3>
          <span className="money sm:hidden">${gig.budget.toLocaleString('en-US')}</span>
          <span className="status" data-status={gig.status}>{gig.status}</span>
        </div>
        <p className="mt-1.5 text-muted line-clamp-2 max-w-[72ch]">{gig.description}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 hint">
          {!actions && <span className="inline-flex items-center gap-2 min-w-0 max-w-full">
            <span aria-hidden="true" className="grid size-6 shrink-0 place-content-center rounded-full bg-[#233553] text-brand font-bold">{name[0].toUpperCase()}</span>
            <span className="truncate">{name}</span>
          </span>}
          {!isNaN(date) && <time dateTime={date.toISOString()}>Posted {date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</time>}
        </div>
      </div>
      <div className="money hidden sm:block sm:pt-0.5">${gig.budget.toLocaleString('en-US')}</div>
      {onSave && <Button variant="ghost" size="icon" disabled={saveDisabled} aria-pressed={saved} aria-label={`Save gig: ${gig.title}`}
        onClick={() => onSave(id)} className="relative -mr-2 -mt-2 max-sm:col-start-2 max-sm:row-start-1">
        <Bookmark size={21} className={saved ? 'text-brand fill-current' : ''} />
      </Button>}
      {actions && <div className="relative actions max-sm:col-span-full">{actions}</div>}
    </article>
  );
}
