import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Search, MousePointer2 } from 'lucide-react';
import { useGigPage } from '../hooks/useGigPage';
import Button from '../components/ui/Button';
import { Empty, Loading, Notice } from '../components/ui/Feedback';
import GigCard from '../components/domain/GigCard';
import interlock from '../assets/interlock.webp';

function GigSearch() {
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
        placeholder="Search by skill or project" className="flex-1 min-w-0 placeholder:text-muted" />
      <Button type="submit">Search<span className="hidden sm:inline"> gigs</span></Button>
    </form>
    <div className="suggestions">
      <span>Try</span>
      {['Design', 'Website', 'React', 'Writing'].map(skill =>
        <Link key={skill} to={'/gigs?q=' + skill}>{skill}</Link>)}
    </div>
  </>;
}

export default function Home() {
  const { gigs, loading, error, reload } = useGigPage('/gigs', { status: 'open', sort: 'recent', limit: 3 });
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>Find work<span>.</span><br />Hire talent<span>.</span></h1>
          <p>Browse freelance gigs with clear budgets, or post a project and choose who you work with.</p>
          <GigSearch />
        </div>
        <div className="sculpture" aria-hidden="true">
          <img src={interlock} alt="" width="1320" height="1135" fetchPriority="high" />
          <span className="pointer designer"><MousePointer2 fill="currentColor" />Designer</span>
          <span className="pointer developer"><MousePointer2 fill="currentColor" />Developer</span>
        </div>
      </section>
      <section aria-labelledby="latest" className="latest">
        <div className="actions justify-between mb-5">
          <h2 id="latest">Latest open gigs</h2>
          <Link className="inline-link flex items-center gap-1" to="/gigs">View all gigs <ArrowUpRight size={17} /></Link>
        </div>
        {loading ? <Loading>Loading gigs…</Loading> : error ? <Notice retry={reload}>{error}</Notice> :
          gigs.length ? <div className="list">{gigs.slice(0, 3).map(gig => <GigCard key={gig.id} gig={gig} />)}</div> :
          <Empty title="No open gigs yet" action={<Button as={Link} to="/gigs/new">Post a gig</Button>}>Have a project in mind? Share a brief and budget.</Empty>}
      </section>
      <footer className="mt-10 text-sm"><a className="inline-link" href="/privacy.html">Privacy policy</a></footer>
    </>
  );
}
