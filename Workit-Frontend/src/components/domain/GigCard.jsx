import { Link } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';

export default function GigCard({ gig, actions }) {
  const id = gig.id || gig._id;
  const date = new Date(gig.createdAt);
  const budget = '$' + gig.budget.toLocaleString('en-US');
  return (
    <article className="row gig">
      <div className="min-w-0">
        <div className="flex items-center gap-x-4 gap-y-1 flex-wrap">
          <h2 className="max-sm:w-full text-lg sm:text-[1.4rem]"><Link to={`/gigs/${id}`} className="row-link">{gig.title}</Link></h2>
          <span className="money sm:hidden">{budget}</span>
          <span className="status" data-status={gig.status}>{gig.status}</span>
        </div>
        {gig.category && <p className="text-brand text-sm font-semibold mt-2">{gig.category}</p>}
        <p className="mt-2 text-muted line-clamp-2 max-w-[68ch] leading-snug">{gig.description}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 hint">
          {!isNaN(date) && <time className="inline-flex items-center gap-1.5" dateTime={date.toISOString()}><CalendarDays size={14} />{date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</time>}
        </div>
      </div>
      <div className="gig-budget hidden sm:block"><span className="hint">Budget · USD</span><div className="money">{budget}</div></div>
      {actions && <div className="relative actions max-sm:col-span-full">{actions}</div>}
    </article>
  );
}
