import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { lazy, Suspense, useEffect } from 'react';
import { Navbar } from './components/ui/Navbar';
import ToastContainer from './components/ui/ToastContainer';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';

const GigCreate = lazy(() => import('./pages/GigCreate'));
const GigDetail = lazy(() => import('./pages/GigDetail'));
const GigFeed = lazy(() => import('./pages/GigFeed'));
const BidsDashboard = lazy(() => import('./pages/BidsDashboard'));
const GigOwnerDashboard = lazy(() => import('./pages/GigOwnerDashboard'));
const Messages = lazy(() => import('./pages/Messages'));
const Profile = lazy(() => import('./pages/Profile'));
const SavedGigs = lazy(() => import('./pages/SavedGigs'));

const RouteLoading = () => (
  <div className="flex min-h-[50vh] items-center justify-center">
    <p className="text-sm font-medium text-zinc-400">Loading page...</p>
  </div>
);

const ProtectedRoute = ({ children }) => {
  const { isSignedIn, isLoaded } = useUser();

  if (!isLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#07111f] text-slate-100">
        <p className="text-sm font-medium text-slate-400">Loading session...</p>
      </div>
    );
  }

  if (!isSignedIn) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

function App() {
  const location = useLocation();
  const { isLoaded } = useUser();
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';
  const isLandingPage = location.pathname === '/';

  useEffect(() => {
    const titles = {
      '/': 'Workit — Freelance Marketplace',
      '/gigs': 'Browse Gigs | Workit',
      '/gigs/new': 'Post a Gig | Workit',
      '/dashboard': 'Your Gigs | Workit',
      '/dashboard/bids': 'Your Bids | Workit',
      '/messages': 'Messages | Workit',
      '/profile': 'Profile | Workit',
      '/saved-gigs': 'Saved Gigs | Workit',
      '/login': 'Sign In | Workit',
      '/register': 'Create Account | Workit',
    };

    document.title = titles[location.pathname] || 'Workit';
  }, [location.pathname]);

  // Public pages should remain visible while Clerk restores a session. A slow
  // auth bootstrap must not turn the landing page into a blank screen.
  if (!isLoaded && !isLandingPage && !isAuthPage) {
    return (
      <div className="min-h-screen bg-zinc-900 text-white flex items-center justify-center">
        <p className="text-sm font-medium text-zinc-400">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {!isAuthPage && <Navbar />}
      {isAuthPage ? (
        <main>
          <Suspense fallback={<RouteLoading />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Routes>
          </Suspense>
        </main>
      ) : (
        <main className={isLandingPage ? '' : 'app-content'}>
          <Suspense fallback={<RouteLoading />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/gigs" element={<GigFeed />} />
              <Route
                path="/gigs/new"
                element={(
                  <ProtectedRoute>
                    <GigCreate />
                  </ProtectedRoute>
                )}
              />
              <Route path="/gigs/:id" element={<GigDetail />} />
              <Route
                path="/dashboard"
                element={(
                  <ProtectedRoute>
                    <GigOwnerDashboard />
                  </ProtectedRoute>
                )}
              />
              <Route
                path="/dashboard/bids"
                element={(
                  <ProtectedRoute>
                    <BidsDashboard />
                  </ProtectedRoute>
                )}
              />
              <Route
                path="/messages"
                element={(
                  <ProtectedRoute>
                    <Messages />
                  </ProtectedRoute>
                )}
              />
              <Route
                path="/profile"
                element={(
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                )}
              />
              <Route
                path="/saved-gigs"
                element={(
                  <ProtectedRoute>
                    <SavedGigs />
                  </ProtectedRoute>
                )}
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
      )}
      
      {/* Toast Container */}
      <ToastContainer />
    </div>
  );
}

export default App;
