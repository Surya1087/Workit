import { lazy, useMemo, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiContext } from '../hooks/useApiClient';
import { createApiClient } from '../services/apiClient';
import ToastProvider from './ui/ToastProvider';

const SignedInAccount = lazy(() => import('./SignedInAccount'));

// App keys this boundary by Clerk ID. No cache, toasts or connections cross accounts.
export default function Account({ userId, children }) {
  const { getToken, isLoaded } = useAuth();
  const api = useMemo(() => ({ client: createApiClient(getToken), isLoaded }), [getToken, isLoaded]);
  const [queries] = useState(() => new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, gcTime: 300_000, retry: false, refetchOnWindowFocus: false },
    },
  }));

  return (
    <ApiContext.Provider value={api}>
      <QueryClientProvider client={queries}>
        <ToastProvider>
          {userId ? <SignedInAccount userId={userId}>{children}</SignedInAccount> : children}
        </ToastProvider>
      </QueryClientProvider>
    </ApiContext.Provider>
  );
}
