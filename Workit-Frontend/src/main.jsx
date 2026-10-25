import { Component, StrictMode } from 'react';
import { ClerkProvider } from '@clerk/clerk-react';
import { Provider } from 'react-redux';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App.jsx';
import { env } from './config/env.js';
import { store } from './store/index.js';

const root = createRoot(document.getElementById('root'));

class AppErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Workit UI error:', error, errorInfo);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#07111f] px-6 text-slate-100">
          <div className="max-w-lg rounded-2xl border border-rose-300/20 bg-rose-300/10 p-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-200">Workit could not load</p>
            <h1 className="mt-3 font-display text-2xl font-extrabold">The interface hit an unexpected error.</h1>
            <p className="mt-3 text-sm leading-6 text-slate-300">Refresh the page and try again. If this continues, check the browser console for the underlying error.</p>
            {import.meta.env.DEV && <p className="mt-4 rounded-lg bg-black/20 p-3 font-mono text-xs text-rose-100">{this.state.error?.message || 'Unknown error'}</p>}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

root.render(
  <StrictMode>
    <AppErrorBoundary>
      <ClerkProvider
        publishableKey={env.clerkPublishableKey}
        afterSignOutUrl="/"
      >
        <Provider store={store}>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </Provider>
      </ClerkProvider>
    </AppErrorBoundary>
  </StrictMode>,
);
