import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { lazy, Suspense, useEffect } from 'react';
import { Navbar } from './components/ui/Navbar';
import ToastContainer from './components/ui/ToastContainer';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const GigCreate = lazy(() => import('./pages/GigCreate'));
const GigDetail = lazy(() => import('./pages/GigDetail'));
const GigFeed = lazy(() => import('./pages/GigFeed'));
const BidsDashboard = lazy(() => import('./pages/BidsDashboard'));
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
      <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center">
        <p className="text-sm font-medium text-slate-600">Loading session...</p>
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

  useEffect(() => {
    const titles = {
      '/': 'Workit — Freelance Marketplace',
      '/gigs': 'Browse Gigs | Workit',
      '/gigs/new': 'Post a Gig | Workit',
      '/dashboard': 'Dashboard | Workit',
      '/dashboard/bids': 'Your Bids | Workit',
      '/messages': 'Messages | Workit',
      '/profile': 'Profile | Workit',
      '/saved-gigs': 'Saved Gigs | Workit',
      '/login': 'Sign In | Workit',
      '/register': 'Create Account | Workit',
    };

    document.title = titles[location.pathname] || 'Workit';
  }, [location.pathname]);

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-zinc-900 text-white flex items-center justify-center">
        <p className="text-sm font-medium text-zinc-400">Loading...</p>
      </div>
    );
  }

  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';

  return (
    <div className="min-h-screen bg-zinc-950">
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
        <main className="mx-auto max-w-6xl px-4 pt-24 pb-10">
          <div className="rounded-3xl border border-zinc-800 bg-zinc-900/30 p-6 shadow-[0_10px_50px_-25px_rgba(0,0,0,0.6)] backdrop-blur">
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
                      <Dashboard />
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
          </div>
        </main>
      )}
      
      {/* Toast Container */}
      <ToastContainer />
    </div>
  );
}

export default App;
