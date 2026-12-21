import { Link } from 'react-router-dom';
import { Bookmark, ArrowUpRight } from 'lucide-react';
import Button from '../ui/Button';

export default function GigPoster({ from, gig, saved, saveDisabled, onSave }) {
  const Heading = from ? 'h2' : 'h3';
  const id = gig.id || gig._id;
  const date = new Date(gig.createdAt);
  return (
    <article className="gig poster">
      <div className="poster-top">
        <span className="status" data-status={gig.status}>{gig.status}</span>
        {gig.category && <p className="hint truncate">{gig.category}</p>}
        {!onSave && <ArrowUpRight aria-hidden="true" size={19} />}
      </div>
      <div className="poster-details">
        <Heading><Link className="row-link" state={{ from }} to={`/gigs/${id}`}>{gig.title}</Link></Heading>
        <p className="line-clamp-2 text-muted leading-snug">{gig.description}</p>
        {!!gig.skills?.length && <ul className="project-skills">
          {gig.skills.slice(0,3).map(skill => <li key={skill}>{skill}</li>)}
        </ul>}
        <div className="poster-byline">
          <span className="money">${gig.budget.toLocaleString('en-US')}</span>
          <div className="min-w-0 text-right">
          <span className="block truncate">{gig.owner?.name || 'Anonymous'}</span>
          {!isNaN(date) && <time dateTime={date.toISOString()}>{date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</time>}
          </div>
        </div>
      </div>
      {onSave && <Button variant="ghost" size="icon" disabled={saveDisabled} aria-pressed={saved} aria-label={`Save gig: ${gig.title}`}
        onClick={() => onSave(id)} className="bookmark">
        <Bookmark size={20} className={saved ? 'text-brand fill-current' : ''} />
      </Button>}
    </article>
  );
}
