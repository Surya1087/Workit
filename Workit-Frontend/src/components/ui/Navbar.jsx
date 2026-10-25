import { SignedIn, SignedOut, UserButton, useAuth } from '@clerk/clerk-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthUser } from '../../hooks/useAuthUser';
import { useEffect, useMemo, useState } from 'react';
import { NotificationBell } from './NotificationBell';

const navLinks = [
  { to: '/gigs', label: 'Browse gigs', icon: 'search' },
  { to: '/gigs/new', label: 'Post a gig', icon: 'plus', protected: true },
  { to: '/dashboard', label: 'Your gigs', icon: 'briefcase', protected: true },
  { to: '/dashboard/bids', label: 'Your bids', icon: 'spark', protected: true },
  { to: '/messages', label: 'Messages', icon: 'message', protected: true },
  { to: '/saved-gigs', label: 'Saved gigs', icon: 'bookmark', protected: true },
  { to: '/profile', label: 'Profile', icon: 'user', protected: true },
];

const Icon = ({ name, className = 'h-4 w-4' }) => {
  const paths = {
    search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    briefcase: <><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M8 6V4.8A1.8 1.8 0 0 1 9.8 3h4.4A1.8 1.8 0 0 1 16 4.8V6M3 11h18M10 11v2h4v-2" /></>,
    spark: <><path d="m12 3 1.3 4.7L18 9l-4.7 1.3L12 15l-1.3-4.7L6 9l4.7-1.3L12 3Z" /><path d="m19 15 .6 2.4L22 18l-2.4.6L19 21l-.6-2.4L16 18l2.4-.6L19 15Z" /></>,
    message: <><path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.6 8.6 0 0 1-3.7-.8L4 20l1.3-3.5A7.3 7.3 0 0 1 4 11.5 7.5 7.5 0 0 1 12 4a7.5 7.5 0 0 1 8 7.5Z" /><path d="M8 11.5h.01M12 11.5h.01M16 11.5h.01" /></>,
    bookmark: <><path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-3-6 3V4.5Z" /></>,
    user: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0" /></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    chevron: <><path d="m8 10 4 4 4-4" /></>,
  };

  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name] || paths.spark}
    </svg>
  );
};

const Brand = ({ compact = false, light = false }) => (
  <Link to="/" className="group flex items-center gap-3" aria-label="Workit home">
    <span className={`relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl border shadow-[0_0_24px_rgba(0,0,0,0.08)] ${light ? 'border-zinc-950/10 bg-zinc-950 text-white' : 'border-white/20 bg-white text-zinc-950'}`}>
      <span className="font-display text-sm font-extrabold">W</span>
      <span className="absolute -right-1 -top-1 h-4 w-4 rounded-full bg-zinc-400/30 blur-[2px]" />
    </span>
    {!compact && <span className={`font-display text-lg font-extrabold tracking-tight ${light ? 'text-zinc-950' : 'text-white'}`}>Workit</span>}
  </Link>
);

export const Navbar = () => {
  const { authUser } = useAuthUser();
  const { isSignedIn, isLoaded, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isLanding = location.pathname === '/';
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');

  useEffect(() => {
    if (isLoaded && isSignedIn && (location.pathname === '/login' || location.pathname === '/register')) {
      navigate('/gigs', { replace: true });
    }
  }, [isLoaded, isSignedIn, location.pathname, navigate]);

  useEffect(() => {
    document.documentElement.style.setProperty('--sidebar-width', isLanding ? '0px' : sidebarCollapsed ? '88px' : '272px');
    return () => document.documentElement.style.removeProperty('--sidebar-width');
  }, [isLanding, sidebarCollapsed]);

  const visibleLinks = useMemo(() => navLinks.filter((link) => !link.protected || authUser), [authUser]);

  const handleSignOut = async () => {
    setMobileMenuOpen(false);
    await signOut();
    navigate('/', { replace: true });
  };

  const handleQuickSearch = (event) => {
    event.preventDefault();
    const term = quickSearch.trim().toLowerCase();
    if (!term) return navigate('/gigs');
    const match = visibleLinks.find((link) => link.label.toLowerCase().includes(term));
    navigate(match?.to || '/gigs');
    setQuickSearch('');
  };

  const isActive = (to) => location.pathname === to || (to !== '/gigs' && location.pathname.startsWith(`${to}/`));

  const renderLink = (link, mobile = false) => (
    <Link
      key={link.to}
      to={link.to}
      onClick={() => mobile && setMobileMenuOpen(false)}
      title={sidebarCollapsed && !mobile ? link.label : undefined}
      className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
        isActive(link.to)
          ? 'bg-white/[0.1] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)]'
          : 'text-slate-400 hover:bg-white/[0.05] hover:text-white'
      } ${sidebarCollapsed && !mobile ? 'justify-center px-2' : ''}`}
    >
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${isActive(link.to) ? 'bg-white/[0.12] text-white' : 'bg-white/[0.04] text-slate-500 group-hover:text-slate-200'}`}>
        <Icon name={link.icon} />
      </span>
      {(!sidebarCollapsed || mobile) && <span>{link.label}</span>}
    </Link>
  );

  if (isLanding) {
    return (
      <header className="absolute left-0 right-0 top-0 z-50 px-4 py-5 sm:px-6 lg:px-10">
        <nav className="mx-auto flex max-w-7xl items-center justify-between rounded-full border border-white/60 bg-white/60 px-4 py-3 shadow-xl shadow-zinc-950/10 backdrop-blur-2xl sm:px-5">
          <Brand light />
          <div className="hidden items-center gap-7 md:flex">
            <Link to="/gigs" className="text-sm font-semibold text-zinc-700 transition hover:text-zinc-950">Explore work</Link>
            <Link to="/gigs/new" className="text-sm font-semibold text-zinc-700 transition hover:text-zinc-950">Post a project</Link>
            <Link to="/login" className="text-sm font-semibold text-zinc-700 transition hover:text-zinc-950">Sign in</Link>
            <Link to="/register" className="rounded-full bg-zinc-950 px-4 py-2 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-zinc-800">Create account</Link>
          </div>
          <button type="button" onClick={() => setMobileMenuOpen((current) => !current)} className="rounded-xl border border-zinc-950/10 bg-white/60 p-2.5 text-zinc-900 md:hidden" aria-label="Toggle menu">
            <Icon name={mobileMenuOpen ? 'close' : 'menu'} />
          </button>
        </nav>
        {mobileMenuOpen && (
          <div className="mx-auto mt-2 max-w-7xl rounded-2xl border border-zinc-950/10 bg-white/90 p-3 shadow-2xl backdrop-blur-xl md:hidden">
            <div className="grid gap-1">
              <Link onClick={() => setMobileMenuOpen(false)} to="/gigs" className="rounded-xl px-4 py-3 text-sm text-zinc-700 hover:bg-zinc-950/[0.06]">Explore work</Link>
              <Link onClick={() => setMobileMenuOpen(false)} to="/gigs/new" className="rounded-xl px-4 py-3 text-sm text-zinc-700 hover:bg-zinc-950/[0.06]">Post a project</Link>
              <Link onClick={() => setMobileMenuOpen(false)} to="/login" className="rounded-xl px-4 py-3 text-sm text-zinc-700 hover:bg-zinc-950/[0.06]">Sign in</Link>
              <Link onClick={() => setMobileMenuOpen(false)} to="/register" className="mt-1 rounded-xl bg-zinc-950 px-4 py-3 text-center text-sm font-bold text-white">Create account</Link>
            </div>
          </div>
        )}
      </header>
    );
  }

  return (
    <>
      <aside className={`fixed bottom-0 left-0 top-0 z-50 hidden border-r border-white/[0.07] bg-slate-950/80 p-4 backdrop-blur-2xl transition-[width] duration-200 lg:block ${sidebarCollapsed ? 'w-[88px]' : 'w-[272px]'}`}>
        <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-between'} px-2 py-2`}>
          <Brand compact={sidebarCollapsed} />
          {!sidebarCollapsed && (
            <button type="button" onClick={() => setSidebarCollapsed(true)} className="rounded-lg p-2 text-slate-500 transition hover:bg-white/[0.06] hover:text-white" aria-label="Collapse sidebar">
              <Icon name="chevron" className="h-4 w-4 rotate-90" />
            </button>
          )}
        </div>

        {sidebarCollapsed && (
          <button type="button" onClick={() => setSidebarCollapsed(false)} className="mx-auto mt-3 flex rounded-lg p-2 text-slate-500 transition hover:bg-white/[0.06] hover:text-white" aria-label="Expand sidebar">
            <Icon name="chevron" className="h-4 w-4 -rotate-90" />
          </button>
        )}

        <div className="mt-8 space-y-1">
          {!sidebarCollapsed && <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-600">Workspace</p>}
          {visibleLinks.map((link) => renderLink(link))}
        </div>

        <div className={`absolute bottom-4 left-4 right-4 ${sidebarCollapsed ? 'flex justify-center' : ''}`}>
          <SignedIn>
            <div className={`rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3 ${sidebarCollapsed ? 'border-0 bg-transparent p-0' : ''}`}>
              {!sidebarCollapsed && <p className="truncate text-xs font-semibold text-slate-200">{authUser?.name || 'Workit member'}</p>}
              {!sidebarCollapsed && <p className="mt-1 truncate text-[11px] text-slate-500">{authUser?.email || 'Ready to build'}</p>}
              <button type="button" onClick={handleSignOut} className={`mt-3 flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-white ${sidebarCollapsed ? 'mt-0 rounded-lg p-2' : ''}`} title={sidebarCollapsed ? 'Log out' : undefined}>
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                {!sidebarCollapsed && 'Log out'}
              </button>
            </div>
          </SignedIn>
        </div>
      </aside>

      <header className="fixed left-0 right-0 top-0 z-40 border-b border-white/[0.07] bg-slate-950/70 px-4 py-3 backdrop-blur-2xl lg:left-[var(--sidebar-width)] lg:px-8">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setMobileMenuOpen(true)} className="rounded-xl border border-white/10 bg-white/[0.05] p-2.5 text-slate-300 lg:hidden" aria-label="Open navigation">
            <Icon name="menu" />
          </button>
          <div className="lg:hidden"><Brand /></div>
          <form onSubmit={handleQuickSearch} className="hidden min-w-0 flex-1 md:block lg:max-w-xl">
            <label className="relative block">
              <span className="sr-only">Quick navigation</span>
              <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input value={quickSearch} onChange={(event) => setQuickSearch(event.target.value)} placeholder="Search workspace..." className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] py-2.5 pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-white/30 focus:bg-white/[0.06]" />
            </label>
          </form>
          <div className="ml-auto flex items-center gap-2">
            <NotificationBell />
            <SignedIn>
              <div className="hidden h-8 w-px bg-white/10 sm:block" />
              <span className="hidden max-w-40 truncate text-sm text-slate-400 sm:block">{authUser?.name || authUser?.email}</span>
              <UserButton appearance={{ elements: { avatarBox: 'h-9 w-9 rounded-xl ring-1 ring-white/15', userButtonPopoverCard: 'border border-white/10 bg-slate-900', userButtonPopoverActionButton: 'hover:bg-white/[0.06]' } }} />
            </SignedIn>
            <SignedOut>
              <Link to="/login" className="hidden rounded-xl px-3 py-2 text-sm font-semibold text-slate-300 hover:text-white sm:block">Sign in</Link>
              <Link to="/register" className="rounded-xl bg-white px-3 py-2 text-sm font-bold text-zinc-950 transition hover:bg-zinc-200">Join Workit</Link>
            </SignedOut>
          </div>
        </div>
      </header>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <button type="button" className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} aria-label="Close navigation" />
          <aside className="relative flex h-full w-[min(86vw,320px)] flex-col border-r border-white/10 bg-slate-950 p-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <Brand />
              <button type="button" onClick={() => setMobileMenuOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-white/[0.06] hover:text-white" aria-label="Close navigation"><Icon name="close" /></button>
            </div>
            <div className="mt-8 space-y-1">{visibleLinks.map((link) => renderLink(link, true))}</div>
            <SignedIn>
              <div className="mt-auto border-t border-white/[0.08] pt-4">
                <p className="truncate text-sm font-semibold text-white">{authUser?.name || 'Workit member'}</p>
                <button type="button" onClick={handleSignOut} className="mt-3 rounded-xl px-3 py-2 text-sm text-slate-400 hover:bg-white/[0.06] hover:text-white">Log out</button>
              </div>
            </SignedIn>
          </aside>
        </div>
      )}
    </>
  );
};
