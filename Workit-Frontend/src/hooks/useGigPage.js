import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useApiClient } from './useApiClient';
import { keys } from '../services/queries';

export const PAGE_SIZE = 20;

export function useGigPage(path, options = {}) {
  const { client } = useApiClient();
  const { search = '', limit = PAGE_SIZE } = options;
  const [term, setTerm] = useState(search);
  const pending = search !== term;
  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => setTerm(search), search ? 260 : 0);
    return () => clearTimeout(timer);
  }, [search, pending]);

  const params = Object.fromEntries(Object.entries(options).filter(([key, value]) => key === 'ids' || value !== ''));
  const query = new URLSearchParams(params).toString();
  const [request, setRequest] = useState({ query, page: 1 });
  if (request.query !== query) setRequest({ query, page: 1 });
  const page = request.page;
  const result = useQuery({
    queryKey: [...keys.listings, path, params, page],
    enabled: !pending,
    queryFn: async ({ signal }) => {
      const { data } = await client.get(path, {
        params: { ...params, limit, skip: (page - 1) * limit },
        signal,
      });
      return { gigs: data.data, summary: data.summary, total: data.total ?? data.data.length };
    },
  });

  // A deletion can remove the only item on the last owner page.
  if (result.data && !result.data.gigs.length && page > 1) {
    const last = Math.max(1, Math.ceil(result.data.total / limit));
    if (last < page) setRequest({ query, page: last });
  }
  return {
    gigs: result.data?.gigs ?? [],
    summary: result.data?.summary,
    total: result.data?.total ?? 0,
    error: result.error && (result.error.response?.data?.error || 'Could not load gigs.'),
    loading: pending || result.isPending,
    page,
    goTo: next => setRequest({ page: next, query }),
    reload: () => result.refetch(),
  };
}
