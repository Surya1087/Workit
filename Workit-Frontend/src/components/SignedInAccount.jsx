import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Provider } from 'react-redux';
import { createAccountStore } from '../store';
import { AccountContext } from '../hooks/useAuthUser';
import { useApiClient } from '../hooks/useApiClient';
import { SocketContext } from '../hooks/useSocket';
import { useAccountSocket } from '../hooks/useAccountSocket';
import { NotificationBell } from './ui/NotificationBell';

function Connection({ children }) {
  const socket = useAccountSocket();
  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>;
}

export default function SignedInAccount({ userId, children }) {
  const [store] = useState(() => createAccountStore(userId));
  const { client } = useApiClient();
  const profile = useQuery({
    queryKey: ['account', userId],
    staleTime: Infinity,
    queryFn: async ({ signal }) => {
      const { data } = await client.get('/auth/me', { signal });
      if (!data.data?.id) throw new Error('Missing account');
      return data.data;
    },
  });

  if (!profile.data) {
    return (
      <div className="min-h-screen grid place-content-center gap-4 text-center">
        {profile.isError ? <>
          <p role="alert">Could not load your account.</p>
          <button className="underline" onClick={() => profile.refetch()}>Retry</button>
        </> : <p role="status">Loading account…</p>}
      </div>
    );
  }

  return (
    <Provider store={store}>
      <AccountContext.Provider value={{ authUser: profile.data, NotificationBell }}>
        <Connection>{children}</Connection>
      </AccountContext.Provider>
    </Provider>
  );
}
