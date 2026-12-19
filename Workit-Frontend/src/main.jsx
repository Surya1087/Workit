import { StrictMode } from 'react';
import { ClerkProvider } from '@clerk/clerk-react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import PageBoundary from './components/PageBoundary';
import App from './App.jsx';
import { env } from './config/env.js';

const root = createRoot(document.getElementById('root'));

root.render(
  <StrictMode>
    <ClerkProvider
      appearance={{
        variables: {
          colorBackground: '#161721', colorText: '#f4f6f8', colorTextSecondary: '#abb4c0',
          colorPrimary: '#adb3ff', colorTextOnPrimaryBackground: '#0a0b10',
          colorInputBackground: '#0a0b10', colorInputText: '#f4f6f8', colorNeutral: '#f4f6f8',
          fontFamily: '"Source Sans 3", sans-serif', borderRadius: '0.65rem',
        },
      }}
      publishableKey={env.clerkPublishableKey}
      proxyUrl={env.clerkPublishableKey.startsWith("pk_live_") ? "/__clerk" : undefined}
      afterSignOutUrl="/"
    >
      <BrowserRouter>
        <PageBoundary>
          <App />
        </PageBoundary>
      </BrowserRouter>
    </ClerkProvider>
  </StrictMode>,
);