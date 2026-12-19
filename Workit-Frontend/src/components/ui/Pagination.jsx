import { PAGE_SIZE } from '../../hooks/useGigPage';

export default function Pagination({ page, total, goTo }) {
  const pages = Math.ceil(total / PAGE_SIZE);
  if (pages <= 1) return null;
  const change = next => {
    goTo(next);
    window.scrollTo(0, 0);
  };
  const style = 'btn btn-sm btn-secondary';
  return (
    <nav aria-label="Gig pages" className="flex flex-wrap items-center justify-center gap-3 text-sm">
      <button className={style} disabled={page === 1} onClick={() => change(page - 1)}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button className={style} disabled={page === pages} onClick={() => change(page + 1)}>Next</button>
    </nav>
  );
}
