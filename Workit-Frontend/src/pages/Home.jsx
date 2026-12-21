import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, ArrowRight, Search } from 'lucide-react';
import { useGigPage } from '../hooks/useGigPage';
import Button from '../components/ui/Button';
import { Empty, Notice } from '../components/ui/Feedback';
import GigSkeleton from '../components/domain/GigSkeleton';
import GigPoster from '../components/domain/GigPoster';
import Shelf from '../components/ui/Shelf';
import { specialties } from '../services/specialties';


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
      <Search size={21} className="shrink-0" />
      <input name="q" type="search" maxLength={200} aria-label="Search gigs"
        placeholder="Search gigs" className="flex-1 min-w-0" />
      <Button type="submit">Search <ArrowRight size={18} aria-hidden="true" /></Button>
    </form>
    <div className="suggestions">
      {suggestions.length > 0 && <span>Try</span>}
      {suggestions.map(skill =>
        <Link key={skill} to={'/gigs?q=' + encodeURIComponent(skill)}>{skill}</Link>)}
    </div>
  </>;
}

export default function Home() {
  const { gigs, loading, error, reload } = useGigPage('/gigs', { status: 'open', sort: 'recent', limit: 16 });
  return (
    <>
      <section className="shell hero">
        <div className="hero-copy">
          <h1>Find your next gig<span>.</span></h1>
          <p>Browse freelance projects or <Link to="/gigs/new" className="inline-link">post your own</Link>.</p>
          <GigSearch gigs={gigs} />
        </div>
      </section>
      <div className={gigs.length === 1 ? 'shell catalog single' : 'shell catalog'}>
        {loading ? <GigSkeleton>Loading gigs…</GigSkeleton> : error ? <Notice retry={reload}>{error}</Notice> :
          gigs.length ? <Shelf title="Latest gigs" link={<Link className="all-gigs" to="/gigs">View all gigs <ArrowUpRight size={16} /></Link>}>
            {gigs.map(gig => <div key={gig.id}><GigPoster gig={gig} /></div>)}
          </Shelf> :
          <Empty title="No open gigs yet" action={<Button as={Link} to="/gigs/new">Post a gig</Button>}>Have a project in mind? Share a brief and budget.</Empty>}
        <section className="hiring">
          <div>
            <h2>Hire by specialty</h2>
            <p>Choose a specialty to start your project brief.</p>
          </div>
          <div className="specialties">
          {specialties.map(label => <Link key={label} className="specialty" aria-label={'Post a gig in ' + label}
            to={'/gigs/new?category=' + encodeURIComponent(label)}>
            <span>{label} <ArrowUpRight size={18} /></span>
          </Link>)}
          </div>
        </section>
      </div>
      {!loading && <footer className="shell mt-10 text-sm"><a className="inline-link" href="/privacy.html">Privacy policy</a></footer>}
    </>
  );
}
