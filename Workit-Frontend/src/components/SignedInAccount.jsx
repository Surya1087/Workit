import { useState } from 'react';
import { useClerk } from '@clerk/clerk-react';
import { useQuery } from '@tanstack/react-query';
import { Provider } from 'react-redux';
import { createDraftStore } from '../hooks/useDraft';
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
  const { signOut } = useClerk();
  const [exitError, setExitError] = useState(false);
  const [leaving, setLeaving] = useState(false);
  async function leave() {
    setLeaving(true);
    try {
      await signOut({ redirectUrl: '/' });
    } catch {
      setExitError(true);
      setLeaving(false);
    }
  }
  const [drafts] = useState(() => createDraftStore(userId));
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
          <button className="btn btn-primary" disabled={leaving} onClick={() => profile.refetch()}>Retry</button>
          <button className="btn btn-secondary" disabled={leaving} onClick={leave}>{leaving ? 'Signing out…' : 'Sign out'}</button>
          {exitError && <p role="alert">Could not sign out. Check your connection and try again.</p>}
        </> : <p role="status">Loading account…</p>}
      </div>
    );
  }

  return (
    <Provider store={store}>
      <AccountContext.Provider value={{ authUser: profile.data, drafts, NotificationBell }}>
        <Connection>{children}</Connection>
      </AccountContext.Provider>
    </Provider>
  );
}
