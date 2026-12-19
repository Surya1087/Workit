import { lazy, Suspense } from 'react';
import { Loading } from './components/ui/Feedback';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import Account from './components/Account';
import { authPath, returnPath } from './services/authPath';
import { Navbar } from './components/ui/Navbar';
import Home from './pages/Home';
const GigOwnerDashboard = lazy(() => import('./pages/GigOwnerDashboard'));
const GigCreate = lazy(() => import('./pages/GigCreate'));
const GigDetail = lazy(() => import('./pages/GigDetail'));
const GigFeed = lazy(() => import('./pages/GigFeed'));
const BidsDashboard = lazy(() => import('./pages/BidsDashboard'));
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

  if (!isLoaded) {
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
        <div className="min-h-screen bg-canvas">
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-panel focus:p-3">Skip to content</a>
          {!isAuthPage && <Navbar key={location.pathname} />}
          <Suspense fallback={<Loading>Loading…</Loading>}>
            {isAuthPage ? (
              <main id="main">
                <Routes>
                  <Route path="/login/*" element={<Login />} />
                  <Route path="/register/*" element={<Register />} />
                </Routes>
              </main>
            ) : (
              <main id="main" className={location.pathname === '/' ? 'shell pb-12' : 'shell py-6 sm:py-10'}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/gigs" element={<GigFeed />} />
                  <Route path="/gigs/:id" element={<GigDetail key={location.pathname} />} />
                  <Route element={<ProtectedRoute />}>
                    <Route path="/gigs/new" element={<GigCreate />} />
                    <Route path="/dashboard" element={<GigOwnerDashboard />} />
                    <Route path="/dashboard/bids" element={<BidsDashboard />} />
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
