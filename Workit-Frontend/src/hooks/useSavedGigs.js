import { useUser } from '@clerk/clerk-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from './useApiClient';
import { readList, writeList } from '../services/accountStorage';
import { keys } from '../services/queries';

export function useSavedGigs() {
  const { user } = useUser();
  const { client } = useApiClient();
  const cache = useQueryClient();
  const localKey = 'savedGigs:' + user?.id;
  const saved = useQuery({
    queryKey: keys.saved,
    enabled: !!user,
    queryFn: async ({ signal }) => {
      const response = await client.get('/saved-gigs', { signal });
      const ids = response.data.data.map(gig => gig.id);
      // Carry over account-specific bookmarks from the local-only feed once.
      const localIds = readList(localKey);
      for (const id of localIds) {
        if (!ids.includes(id) && /^[a-f0-9]{24}$/i.test(id)) {
          try {
            await client.post('/saved-gigs/' + id, {}, { signal });
            ids.push(id);
          } catch (error) {
            if (error.response?.status !== 404) throw error;
          }
        }
      }
      if (localIds.length) writeList(localKey, []);
      return ids;
    },
  });
  const ids = saved.data ?? [];
  const change = useMutation({
    mutationFn: async id => {
      const remove = ids.includes(id);
      const url = '/saved-gigs/' + id;
      if (remove) await client.delete(url);
      else await client.post(url);
      return { id, remove };
    },
    onSuccess({ id, remove }) {
      cache.setQueryData(keys.saved, current => remove
        ? current.filter(item => item !== id)
        : [...new Set([id, ...current])]);
    },
  });
  return { ids, loading: !!user && saved.isPending, error: saved.isError, retry: saved.refetch,
    toggle: change.mutate, busy: saved.isFetching || change.isPending, failed: change.isError };
}
