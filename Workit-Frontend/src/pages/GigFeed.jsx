import { Search, SlidersHorizontal, Plus, X } from 'lucide-react';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { Empty, Notice } from '../components/ui/Feedback';
import { useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useGigPage } from '../hooks/useGigPage';
import Pagination from '../components/ui/Pagination';
import { authPath } from '../services/authPath';
import { useSavedGigs } from '../hooks/useSavedGigs';
import { useUser } from '@clerk/clerk-react';
import GigSkeleton from '../components/domain/GigSkeleton';
import GigPoster from '../components/domain/GigPoster';
import AdvancedGigFilters from '../components/domain/AdvancedGigFilters';

function filterLabel(key, value) {
  if (key === 'minBudget' || key === 'maxBudget') {
    return (key === 'minBudget' ? 'Min $' : 'Max $') + value;
  }
  const date = new Date(value + 'T00:00:00');
  const formatted = isNaN(date) ? value : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  return (key === 'startDate' ? 'From ' : 'To ') + formatted;
}

const GigFeed = ({ savedPage = false }) => {
  const navigate = useNavigate();
  const { user } = useUser();
  const saved = useSavedGigs();
  const [params, setParams] = useSearchParams();
  const search = (params.get('q') || '').slice(0, 200);
  const update = (changes, replace = false) => {
    // BrowserRouter updates history before React finishes rendering the prior transition.
    // Merge rapid filter changes with the latest URL, not the previous render.
    const next = new URLSearchParams(window.location.search);
    next.delete('page');
    next.delete('save');
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace });
  };
  const statuses = user ? ['all', 'open', 'saved'] : ['all', 'open'];
  const status = params.get('status');
  const statusFilter = savedPage ? 'saved' : statuses.includes(status) ? status : 'all';
  const sort = params.get('sort');
  const sortBy = ['oldest', 'highest-budget', 'lowest-budget'].includes(sort) ? sort : 'recent';
  const filterButton = useRef(null);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const advancedFilters = Object.fromEntries(['minBudget', 'maxBudget', 'startDate', 'endDate']
    .map(key => [key, params.get(key) || '']));
  const pageNumber = Number(params.get('page'));
  const page = Number.isSafeInteger(pageNumber) && pageNumber > 0 && pageNumber <= 1000000 ? pageNumber : 1;
  const goTo = (number, replace) => update({ page: number > 1 ? number : '' }, replace);
  const savedOnly = statusFilter === 'saved';
  const results = useGigPage('/gigs', {
    search: search.trim(), status: savedOnly ? 'all' : statusFilter, sort: sortBy, ...advancedFilters,
    ...(savedOnly && { ids: saved.ids.join(',') }),
  }, { page, goTo, ready: !savedOnly || (!saved.loading && !saved.error) });
  const { gigs, total, error, loading } = results;
  const waiting = loading || (savedOnly && saved.loading);

  const toggleSaveGig = (id) => {
    if (!user) {
      const back = new URLSearchParams(window.location.search);
      back.set('save', id);
      return navigate(authPath('/login', '/gigs?' + back));
    }
    saved.toggle(id);
  };

  const applied = Object.entries(advancedFilters).filter(([, value]) => value);
  const filterCount = applied.length;
  const clearFilters = () => setParams(savedOnly && !savedPage ? { status: 'saved' } : {});
  const requested = user && params.get('save');
  const target = requested && gigs.find(gig => gig.id === requested);
  const dismissSave = () => update({ page: params.get('page') }, true);
  const listPath = (savedPage ? '/saved-gigs' : '/gigs') + (params.size ? '?' + params : '');
  const emptyTitle = search ? `No matches for “${search}”` :
    filterCount ? 'No gigs match these filters' : statusFilter === 'open' ? 'No open gigs right now' : 'No gigs posted yet';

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
            onChange={event => update({ q: event.target.value }, true)} placeholder='Search gigs by keyword' className='pl-11 bg-panel' />
        </div>
        <Button ref={filterButton} variant='secondary' data-active={filterCount > 0} onClick={() => setShowAdvancedFilters(true)} aria-haspopup='dialog'>
          <SlidersHorizontal size={17} />Filters {filterCount > 0 && `(${filterCount})`}
        </Button>
        <select aria-label='Sort gigs' value={sortBy} onChange={e => update({ sort: e.target.value })} className='field justify-self-end'>
          <option value='recent'>Most recent</option>
          <option value='oldest'>Oldest first</option>
          <option value='highest-budget'>Highest budget</option>
          <option value='lowest-budget'>Lowest budget</option>
        </select>
      </div>
      {filterCount > 0 && (
        <div role="group" aria-label="Applied filters" className="applied-filters">
          {applied.map(([key, value]) => {
            const label = filterLabel(key, value);
            return <button key={key} aria-label={'Remove ' + label} onClick={event => {
              const { nextElementSibling, previousElementSibling } = event.currentTarget;
              (nextElementSibling || previousElementSibling || filterButton.current)?.focus();
              update({ [key]: '' });
            }}>
              {label}<X size={15} aria-hidden="true" />
            </button>;
          })}
        </div>
      )}
      <div className="feed-tabs actions justify-between">
        <div className='tabs'>
          {savedPage ? <Link to="/gigs" className="inline-link">Browse gigs</Link> :
          statuses.map(status => <button key={status} className='tab capitalize' aria-pressed={statusFilter === status}
            onClick={() => update({ status })}>{status[0].toUpperCase() + status.slice(1)}</button>)}
        </div>
        <div className='actions hint'>
          {(filterCount > 0 || search) && <button className='inline-link min-h-11' onClick={clearFilters}>Clear filters</button>}
          {!waiting && !error && <span role='status'>{total} {total === 1 ? 'gig' : 'gigs'}</span>}
        </div>
      </div>
      {requested && !waiting && !error && !saved.error && (
        <div className="actions panel inset my-4">
          <p className="min-w-0 flex-auto basis-full sm:basis-48" role="status">{!target ? 'This gig is no longer in these results.' :
            saved.ids.includes(target.id) ? `“${target.title}” is in your saved gigs.` : `Save “${target.title}” for later?`}</p>
          {target && !saved.ids.includes(target.id) && (
            <Button size="sm" disabled={saved.busy} onClick={() => saved.toggle(target.id)}>Save gig</Button>
          )}
          <Button variant="ghost" size="sm" onClick={dismissSave}>Dismiss</Button>
        </div>
      )}
      {saved.failed && <Notice>Could not update saved gigs. Try the bookmark again.</Notice>}
      {saved.error && <Notice retry={() => saved.retry()}>Could not load saved gigs.</Notice>}
      {savedOnly && saved.error ? null : waiting ? <GigSkeleton>Searching gigs…</GigSkeleton> : error ? <Notice retry={results.reload}>{error}</Notice> :
        gigs.length ? <div className='poster-grid mb-6'>{gigs.map(gig => (
          <GigPoster from={listPath} key={gig.id} gig={gig} saved={saved.ids.includes(gig.id)} saveDisabled={saved.busy || saved.error} onSave={toggleSaveGig} />
        ))}</div> : savedOnly && !filterCount && !search ? (
          <Empty title="No saved gigs" action={<Button variant="secondary" onClick={() => savedPage ? navigate('/gigs') : update({ status: 'all' })}>Browse gigs</Button>}>
            Use the bookmark beside a gig to find it here.
          </Empty>
        ) : <Empty title={emptyTitle} action={search || filterCount || statusFilter === 'open'
          ? <Button variant="secondary" onClick={clearFilters}>{savedOnly ? 'Show all saved gigs' : 'Show all gigs'}</Button>
          : <Button as={Link} to="/gigs/new">Post a gig</Button>}>
          {search ? 'Try fewer words or check the spelling.' : filterCount ? 'Try a wider range of budgets or dates.' : 'Check back later or post a project of your own.'}
        </Empty>}
      <Pagination {...results} />
      {showAdvancedFilters && <AdvancedGigFilters initial={advancedFilters} onClose={() => setShowAdvancedFilters(false)} onFilterChange={filters => update(filters)} />}
    </>
  );
};

export default GigFeed;
