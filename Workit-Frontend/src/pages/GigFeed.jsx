import { Search, SlidersHorizontal, Plus } from 'lucide-react';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { Empty, Loading, Notice } from '../components/ui/Feedback';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useGigPage } from '../hooks/useGigPage';
import Pagination from '../components/ui/Pagination';
import { authPath } from '../services/authPath';
import { readList, writeList } from '../services/accountStorage';
import { useUser } from '@clerk/clerk-react';
import GigCard from '../components/domain/GigCard';
import AdvancedGigFilters from '../components/domain/AdvancedGigFilters';

const GigFeed = () => {
  const navigate = useNavigate();
  const { user } = useUser();
  const savedKey = `savedGigs:${user?.id}`;
  const [savedGigs, setSavedGigs] = useState(() => user ? readList(savedKey) : []);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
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
    ...(savedOnly && { ids: savedGigs.join(',') }),
  });
  const { gigs, total, error, loading } = results;

  const toggleSaveGig = (id) => {
    if (!user) return navigate(authPath('/login', '/gigs'));
    const next = savedGigs.includes(id) ? savedGigs.filter(item => item !== id) : [...savedGigs, id];
    setSavedGigs(next);
    writeList(savedKey, next);
  };

  const filterCount = Object.values(advancedFilters).filter(Boolean).length;
  const clearFilters = () => {
    setSearch('');
    if (!savedOnly) setStatusFilter('all');
    setAdvancedFilters({ minBudget: '', maxBudget: '', startDate: '', endDate: '' });
  };

  return (
    <>
      <div className='actions justify-between mb-6'>
        <h1>Browse gigs</h1>
        <Button as={Link} to='/gigs/new' size='sm' className={user ? 'sm:hidden' : ''}><Plus size={16} />Post a gig</Button>
      </div>
      <div className='grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]'>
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
          {(user ? ['all', 'open', 'saved'] : ['all', 'open']).map(status => <button key={status} className='tab capitalize' aria-pressed={statusFilter === status}
            onClick={() => setStatusFilter(status)}>{status[0].toUpperCase() + status.slice(1)}</button>)}
        </div>
        <div className='actions hint'>
          {(filterCount > 0 || search) && <button className='inline-link' onClick={clearFilters}>Clear filters</button>}
          {!loading && !error && <span role='status'>{total} {total === 1 ? 'gig' : 'gigs'}</span>}
        </div>
      </div>
      {loading ? <Loading>Searching gigs…</Loading> : error ? <Notice retry={results.reload}>{error}</Notice> :
        gigs.length ? <div className='list mb-6'>{gigs.map(gig => (
          <GigCard key={gig.id} gig={gig} saved={savedGigs.includes(gig.id)} onSave={toggleSaveGig} />
        ))}</div> : savedOnly && !filterCount && !search ? (
          <Empty title="No saved gigs" action={<Button variant="secondary" onClick={() => setStatusFilter('all')}>Browse gigs</Button>}>
            Use the bookmark beside a gig to find it here on this device.
          </Empty>
        ) : <Empty title='No gigs found' action={<Button variant='secondary' onClick={clearFilters}>Clear filters</Button>}>Try a shorter search or a wider budget range.</Empty>}
      <Pagination {...results} />
      {showAdvancedFilters && <AdvancedGigFilters initial={advancedFilters} onClose={() => setShowAdvancedFilters(false)} onFilterChange={setAdvancedFilters} />}
    </>
  );
};

export default GigFeed;
