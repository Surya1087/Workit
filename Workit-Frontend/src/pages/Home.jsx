import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Search } from 'lucide-react';
import { useGigPage } from '../hooks/useGigPage';
import Button from '../components/ui/Button';
import { Empty, Notice } from '../components/ui/Feedback';
import GigSkeleton from '../components/domain/GigSkeleton';
import GigCard from '../components/domain/GigCard';
import Interlock from '../components/ui/Interlock';

function GigSearch({ gigs }) {
  const suggestions = ['Design', 'Website', 'React', 'Writing', 'Landing page', 'Mobile', 'Logo', 'Video']
    .filter(term => gigs.some(gig => [gig.title, gig.description].some(value =>
      value?.toLowerCase().includes(term.toLowerCase())))).slice(0, 4);
  const navigate = useNavigate();
  function search(event) {
    event.preventDefault();
    const term = new FormData(event.currentTarget).get('q').trim();
    navigate(term ? '/gigs?q=' + encodeURIComponent(term) : '/gigs');
  }

  return <>
    <form role="search" className="hero-search" onSubmit={search}>
      <Search size={21} className="shrink-0 text-muted" />
      <input name="q" type="search" maxLength={200} aria-label="Search gigs"
        placeholder="Search gigs" className="flex-1 min-w-0 placeholder:text-muted" />
      <Button type="submit">Search<span className="hidden lg:inline"> gigs</span></Button>
    </form>
    <div className="suggestions">
      {suggestions.length > 0 && <span>Try</span>}
      {suggestions.map(skill =>
        <Link key={skill} to={'/gigs?q=' + encodeURIComponent(skill)}>{skill}</Link>)}
    </div>
  </>;
}

export default function Home() {
  const { gigs, loading, error, reload } = useGigPage('/gigs', { status: 'open', sort: 'recent', limit: 3 });
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>Find work.<br /><span>Hire talent.</span></h1>
          <p>Explore freelance gigs with clear budgets or post a project and choose your freelancer.</p>
          <GigSearch gigs={gigs} />
        </div>
        <Interlock />
      </section>
      <section aria-labelledby="latest" className="latest">
        <div className="actions justify-between mb-5">
          <h2 id="latest">Latest open gigs</h2>
          <Link className="inline-link min-h-11 flex items-center gap-1" to="/gigs">View all gigs <ArrowUpRight size={17} /></Link>
        </div>
        {loading ? <GigSkeleton>Loading gigs…</GigSkeleton> : error ? <Notice retry={reload}>{error}</Notice> :
          gigs.length ? <div className="list">{gigs.slice(0, 3).map(gig => <GigCard key={gig.id} gig={gig} />)}</div> :
          <Empty title="No open gigs yet" action={<Button as={Link} to="/gigs/new">Post a gig</Button>}>Have a project in mind? Share a brief and budget.</Empty>}
      </section>
      {!loading && <footer className="mt-10 text-sm"><a className="inline-link" href="/privacy.html">Privacy policy</a></footer>}
    </>
  );
}
