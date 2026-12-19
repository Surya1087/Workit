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
          colorBackground: '#181c22', colorText: '#f4f6f8', colorTextSecondary: '#abb4c0',
          colorPrimary: '#99bcff', colorTextOnPrimaryBackground: '#101216',
          colorInputBackground: '#101216', colorInputText: '#f4f6f8', colorNeutral: '#f4f6f8',
          fontFamily: '"Source Sans 3", sans-serif', borderRadius: '0.65rem',
        },
      }}
      publishableKey={env.clerkPublishableKey}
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