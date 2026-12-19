import { Search, SlidersHorizontal, Plus } from 'lucide-react';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { Empty, Loading, Notice } from '../components/ui/Feedback';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useGigPage } from '../hooks/useGigPage';
import Pagination from '../components/ui/Pagination';
import { authPath } from '../services/authPath';
import { useSavedGigs } from '../hooks/useSavedGigs';
import { useUser } from '@clerk/clerk-react';
import GigCard from '../components/domain/GigCard';
import AdvancedGigFilters from '../components/domain/AdvancedGigFilters';

const GigFeed = ({ savedPage = false }) => {
  const navigate = useNavigate();
  const { user } = useUser();
  const saved = useSavedGigs();
  const [params, setParams] = useSearchParams();
  const search = (params.get('q') || '').slice(0, 200);
  const setSearch = q => setParams(q ? { q } : {}, { replace: true });
  const [statusFilter, setStatusFilter] = useState(savedPage ? 'saved' : 'all');
  const [sortBy, setSortBy] = useState('recent');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState({
    minBudget: '',
    maxBudget: '',
    startDate: '',
    endDate: '',
  });
  const savedOnly = statusFilter === 'saved';
  const results = useGigPage('/gigs', {
    search: search.trim(), status: savedOnly ? 'all' : statusFilter, sort: sortBy, ...advancedFilters,
    ...(savedOnly && { ids: saved.ids.join(',') }),
  });
  const { gigs, total, error, loading } = results;
  const waiting = loading || (savedOnly && saved.loading);

  const toggleSaveGig = (id) => {
    if (!user) return navigate(authPath('/login', '/gigs'));
    saved.toggle(id);
  };

  const filterCount = Object.values(advancedFilters).filter(Boolean).length;
  const clearFilters = () => {
    setSearch('');
    if (!savedOnly) setStatusFilter('all');
    setAdvancedFilters({ minBudget: '', maxBudget: '', startDate: '', endDate: '' });
  };

  return (
    <>
      <div className='actions justify-between mb-6 feed-heading'>
        <h1>{savedPage ? 'Saved gigs' : 'Browse gigs'}</h1>
        <Button as={Link} to='/gigs/new' size='sm' className={user ? 'sm:hidden' : ''}><Plus size={16} />Post a gig</Button>
      </div>
      <div className='feed-tools grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]'>
        <div className='relative max-sm:col-span-2'>
          <Search className='absolute left-4 top-3.5 text-muted' size={19} />
          <Input type='search' aria-label='Search gigs' maxLength={200} value={search}
            onChange={event => setSearch(event.target.value)} placeholder='Search titles and descriptions' className='pl-11 bg-panel' />
        </div>
        <Button variant='secondary' onClick={() => setShowAdvancedFilters(true)} aria-haspopup='dialog'>
          <SlidersHorizontal size={17} />Filters {filterCount > 0 && `(${filterCount})`}
        </Button>
        <select aria-label='Sort gigs' value={sortBy} onChange={e => setSortBy(e.target.value)} className='field justify-self-end'>
          <option value='recent'>Most recent</option>
          <option value='oldest'>Oldest first</option>
          <option value='highest-budget'>Highest budget</option>
          <option value='lowest-budget'>Lowest budget</option>
        </select>
      </div>
      <div className='actions justify-between mt-4'>
        <div className='tabs'>
          {savedPage ? <Link to="/gigs" className="inline-link">Browse gigs</Link> :
          (user ? ['all', 'open', 'saved'] : ['all', 'open']).map(status => <button key={status} className='tab capitalize' aria-pressed={statusFilter === status}
            onClick={() => setStatusFilter(status)}>{status[0].toUpperCase() + status.slice(1)}</button>)}
        </div>
        <div className='actions hint'>
          {(filterCount > 0 || search) && <button className='inline-link' onClick={clearFilters}>Clear filters</button>}
          {!waiting && !error && <span role='status'>{total} {total === 1 ? 'gig' : 'gigs'}</span>}
        </div>
      </div>
      {saved.failed && <Notice>Could not update saved gigs. Try the bookmark again.</Notice>}
      {saved.error && <Notice retry={() => saved.retry()}>Could not load saved gigs.</Notice>}
      {savedOnly && saved.error ? null : waiting ? <Loading>Searching gigs…</Loading> : error ? <Notice retry={results.reload}>{error}</Notice> :
        gigs.length ? <div className='list mb-6'>{gigs.map(gig => (
          <GigCard key={gig.id} gig={gig} saved={saved.ids.includes(gig.id)} saveDisabled={saved.busy || saved.error} onSave={toggleSaveGig} />
        ))}</div> : savedOnly && !filterCount && !search ? (
          <Empty title="No saved gigs" action={<Button variant="secondary" onClick={() => savedPage ? navigate('/gigs') : setStatusFilter('all')}>Browse gigs</Button>}>
            Use the bookmark beside a gig to find it here.
          </Empty>
        ) : <Empty title='No gigs found' action={<Button variant='secondary' onClick={clearFilters}>Clear filters</Button>}>Try a shorter search or a wider budget range.</Empty>}
      <Pagination {...results} />
      {showAdvancedFilters && <AdvancedGigFilters initial={advancedFilters} onClose={() => setShowAdvancedFilters(false)} onFilterChange={setAdvancedFilters} />}
    </>
  );
};

export default GigFeed;
