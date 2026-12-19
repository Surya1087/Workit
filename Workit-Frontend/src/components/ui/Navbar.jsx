import { SignedIn, SignedOut, UserButton } from '@clerk/clerk-react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Plus } from 'lucide-react';
import { useRef, useState } from 'react';
import { useAuthUser } from '../../hooks/useAuthUser';
import { authPath } from '../../services/authPath';
import WorkspaceSearch from './WorkspaceSearch';
import Brand from './Brand';
import Button from './Button';

export const Navbar = () => {
  const { authUser, NotificationBell } = useAuthUser();
  const { pathname, search, hash } = useLocation();
  const destination = pathname + search + hash;
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);
  const links = [['/gigs', 'Browse gigs']];
  if (authUser) links.push(['/dashboard', 'Your gigs'], ['/dashboard/bids', 'Your bids'], ['/messages', 'Messages'], ['/saved-gigs', 'Saved gigs'], ['/profile', 'Profile']);
  else links.push(['/gigs/new', 'Post a gig']);

  return (
    <header className="sticky top-0 z-40 bg-canvas border-b border-line" onKeyDown={event => {
      if (open && event.key === 'Escape') { setOpen(false); toggle.current.focus(); }
    }}>
      <nav aria-label="Main" className="shell relative flex min-h-16 lg:min-h-19 items-center gap-3 lg:gap-5 xl:gap-10">
        <Brand />
        <button className="btn btn-icon btn-ghost order-last lg:hidden" aria-label="Toggle menu"
          ref={toggle} aria-controls="nav-links" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X /> : <Menu />}
        </button>
        <div id="nav-links" className={`${open ? 'flex' : 'hidden'} max-lg:max-h-[75dvh] max-lg:overflow-y-auto absolute top-full inset-x-0 flex-col panel inset shadow-xl lg:static lg:flex lg:flex-row lg:gap-4 xl:gap-7 lg:p-0 lg:bg-transparent lg:border-0 lg:shadow-none`}>
          {links.map(([to, label]) => (
            <Link key={to} className="nav-link" to={to} aria-current={pathname === to ? 'page' : undefined} onClick={() => setOpen(false)}>{label}</Link>
          ))}
          <SignedIn><Link to="/gigs/new" className="nav-link sm:hidden" onClick={() => setOpen(false)}>Post a gig</Link></SignedIn>
          <SignedOut><Link className="nav-link sm:hidden" to={authPath('/login', destination)}>Sign in</Link></SignedOut>
        </div>
        <div className="ml-auto flex items-center gap-1 sm:gap-1 xl:gap-4">
          <SignedOut>
            <Link className="nav-link hidden sm:flex" to={authPath('/login', destination)}>Sign in</Link>
            <Button variant="secondary" size="sm" as={Link} to={authPath('/register', destination)}>Get started</Button>
          </SignedOut>
          <SignedIn>
            <Button as={Link} to="/gigs/new" size="sm" className="hidden sm:inline-flex"><Plus size={16} />Post a gig</Button>
            <div className="hidden lg:block"><WorkspaceSearch links={links} /></div>
            {NotificationBell && <NotificationBell onOpen={() => setOpen(false)} />}
            <UserButton appearance={{ elements: { avatarBox: 'w-9 h-9' } }} />
          </SignedIn>
        </div>
      </nav>
    </header>
  );
};
