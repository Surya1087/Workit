import { Link } from 'react-router-dom';
import { Plus, ArrowUpRight } from 'lucide-react';
import { useGigPage } from '../hooks/useGigPage';
import Button from '../components/ui/Button';
import { Empty, Loading, Notice } from '../components/ui/Feedback';
import GigCard from '../components/domain/GigCard';
import project from '../assets/project.svg?no-inline';

export default function Home() {
  const { gigs, loading, error, reload } = useGigPage('/gigs', { status: 'open', sort: 'recent', limit: 3 });
  return (
    <>
      <section className="hero">
        <div>
          <h1>Find a gig.<br />Hire for yours.</h1>
          <p className="mt-6 text-lg sm:text-xl text-muted max-w-[42ch]">See budgets before you bid on freelance work. Hiring? Post a brief and compare proposals.</p>
          <div className="actions mt-8">
            <Button as={Link} to="/gigs" className="sm:px-6 sm:min-h-13">Browse gigs</Button>
            <Button as={Link} to="/gigs/new" variant="secondary" className="sm:px-6 sm:min-h-13"><Plus size={18} />Post a gig</Button>
          </div>
        </div>
        <img className="hero-art" src={project} alt="" width="560" height="442" fetchPriority="high" />
      </section>
      <section aria-labelledby="latest">
        <div className="actions justify-between mb-4">
          <h2 id="latest">Latest open gigs</h2>
          <Link className="inline-link flex items-center gap-1" to="/gigs">View all gigs <ArrowUpRight size={17} /></Link>
        </div>
        {loading ? <Loading>Loading gigs…</Loading> : error ? <Notice retry={reload}>{error}</Notice> :
          gigs.length ? <div className="list">{gigs.slice(0, 3).map(gig => <GigCard key={gig.id} gig={gig} />)}</div> :
          <Empty title="No open gigs yet" action={<Button as={Link} to="/gigs/new">Post a gig</Button>}>Have a project in mind? Share your brief and budget.</Empty>}
      </section>
    </>
  );
}
