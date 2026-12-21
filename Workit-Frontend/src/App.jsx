import { lazy, Suspense, useEffect } from 'react';
import { Loading } from './components/ui/Feedback';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import Account from './components/Account';
import { authPath, returnPath } from './services/authPath';
import { Navbar } from './components/ui/Navbar';
import Home from './pages/Home';
const Dashboard = lazy(() => import('./pages/Dashboard'));
const GigOwnerDashboard = lazy(() => import('./pages/GigOwnerDashboard'));
const GigCreate = lazy(() => import('./pages/GigCreate'));
const GigDetail = lazy(() => import('./pages/GigDetail'));
const GigFeed = lazy(() => import('./pages/GigFeed'));
const BidsDashboard = lazy(() => import('./pages/BidsDashboard'));
const Profile = lazy(() => import('./pages/Profile'));
const SavedGigs = lazy(() => import('./pages/SavedGigs'));
const Messages = lazy(() => import('./pages/Messages'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));

const ProtectedRoute = () => {
  const { isSignedIn } = useUser();
  const { pathname, search, hash } = useLocation();
  if (!isSignedIn) {
    return <Navigate to={authPath('/login', pathname + search + hash)} replace />;
  }
  return <Outlet />;
};

function App() {
  const location = useLocation();
  const { isLoaded, user } = useUser();

  useEffect(() => {
    const titles = {
      '/': 'Workit — Freelance Marketplace',
      '/gigs': 'Browse Gigs | Workit',
      '/gigs/new': 'Post a Gig | Workit',
      '/dashboard': 'Dashboard | Workit',
      '/dashboard/gigs': 'Your Gigs | Workit',
      '/dashboard/bids': 'Your Bids | Workit',
      '/messages': 'Messages | Workit',
      '/profile': 'Profile | Workit',
      '/saved-gigs': 'Saved Gigs | Workit',
      '/login': 'Sign In | Workit',
      '/register': 'Create Account | Workit',
    };

    if (!titles[location.pathname] && location.pathname.startsWith('/gigs/')) return;
    if (location.pathname.startsWith('/login/')) document.title = 'Account access | Workit';
    else if (location.pathname.startsWith('/register/')) document.title = titles['/register'];
    else document.title = titles[location.pathname] || 'Workit';
  }, [location.pathname]);

  if (!isLoaded && !['/', '/gigs', '/login', '/register'].includes(location.pathname)) {
    return (
      <div className="min-h-screen bg-zinc-900 text-white flex items-center justify-center">
        <p className="text-sm font-medium text-zinc-400">Loading...</p>
      </div>
    );
  }

  const isAuthPage = /^\/(login|register)(\/|$)/.test(location.pathname);
  if (isAuthPage && user) return <Navigate replace to={returnPath(location.search)} />;

  return (
    <Suspense fallback={<Loading>Loading…</Loading>}>
      <Account key={user?.id || 'guest'} userId={user?.id}>
        <div className={user ? 'min-h-screen bg-canvas has-dock' : 'min-h-screen bg-canvas'}>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-panel focus:p-3">Skip to content</a>
          {!isAuthPage && <Navbar key={location.pathname} />}
          <Suspense fallback={<Loading>Loading…</Loading>}>
            {isAuthPage ? (
              <main tabIndex={-1} id="main">
                <Routes>
                  <Route path="/login/*" element={<Login />} />
                  <Route path="/register/*" element={<Register />} />
                </Routes>
              </main>
            ) : (
              <main tabIndex={-1} id="main" className={location.pathname === '/' ? 'shell pb-12' : 'shell py-6 sm:py-10'}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/gigs" element={<GigFeed />} />
                  <Route path="/gigs/:id" element={<GigDetail key={location.pathname} />} />
                  <Route element={<ProtectedRoute />}>
                    <Route path="/gigs/new" element={<GigCreate />} />
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/dashboard/gigs" element={<GigOwnerDashboard />} />
                    <Route path="/dashboard/bids" element={<BidsDashboard />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/saved-gigs" element={<SavedGigs />} />
                    <Route path="/messages" element={<Messages />} />
                  </Route>
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
            )}
          </Suspense>
        </div>
      </Account>
    </Suspense>
  );
}

export default App;
