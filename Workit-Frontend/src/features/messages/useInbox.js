import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../hooks/useApiClient';
import { useSocket } from '../../hooks/useSocket';
import { keys } from '../../services/queries';

export function useConversations(refresh = false) {
  const { client } = useApiClient();
  return useQuery({
    queryKey: keys.conversations,
    ...(refresh && { staleTime: 0 }),
    queryFn: async ({ signal }) => (await client.get('/messages', { signal })).data.data,
  });
}

// A new message may arrive while the history request is pending.
export function appendMessage(history, message) {
  if (!history) return history;
  return { ...history, rows: appendRow(history.rows, message) };
}

function appendRow(rows, message) {
  if (!rows || rows.some(row => row._id === message._id)) return rows;
  return [...rows, message];
}

export function updatePreview(cache, info, message, unread = false) {
  cache.setQueryData(keys.conversations, rows => {
    if (!rows) return rows;
    const existing = rows.find(row => row.userId === info.userId);
    const updated = {
      ...existing, ...info,
      lastMessage: message.content,
      lastMessageTime: message.createdAt,
      unreadCount: unread ? (existing?.unreadCount || 0) + 1 : 0,
    };
    return [updated, ...rows.filter(row => row.userId !== info.userId)];
  });
}

export function useThread(id) {
  const { client } = useApiClient();
  const cache = useQueryClient();
  const socket = useSocket();
  const path = encodeURIComponent(id);
  const profile = useQuery({
    queryKey: keys.recipient(id),
    enabled: Boolean(id),
    queryFn: async ({ signal }) => {
      const { data: { data: user } } = await client.get(`/users/${path}`, { signal });
      if ((user._id || user.id) !== id) throw new Error('Recipient mismatch');
      return { userId: id, userName: user.name };
    },
  });
  const history = useQuery({
    queryKey: keys.thread(id),
    enabled: Boolean(id),
    queryFn: async ({ signal }) => {
      const before = new Set(cache.getQueryData(keys.thread(id))?.rows.map(row => row._id));
      const incoming = [];
      const buffer = event => {
        if (event.senderId === id) incoming.push({ ...event, _id: event.id });
      };
      socket?.on('message:new', buffer);
      try {
        const { data } = await client.get(`/messages/${path}`, { signal });
        const current = cache.getQueryData(keys.thread(id));
        // Only the tail is new activity. A concurrent older page adds rows at the front.
        const rows = current?.rows ?? [];
        const lastKnown = rows.findLastIndex(row => before.has(row._id));
        const sent = rows.slice(lastKnown + 1);
        const latest = [...sent, ...incoming].reduce(appendRow, data.data);
        // Retain older pages across background refreshes if the windows overlap.
        const overlap = current?.rows.findIndex(row => row._id === latest[0]?._id);
        if (data.nextCursor && overlap > 0) {
          return { ...current, rows: [...current.rows.slice(0, overlap), ...latest] };
        }
        return { rows: latest, nextCursor: data.nextCursor };
      } finally {
        socket?.off('message:new', buffer);
      }
    },
  });

  useEffect(() => {
    if (!id || !history.isSuccess) return;
    cache.setQueryData(keys.conversations, rows => rows?.map(row =>
      row.userId === id && row.unreadCount ? { ...row, unreadCount: 0 } : row
    ));
  }, [cache, id, history.isSuccess]);

  useEffect(() => {
    const receive = event => {
      const active = event.senderId === id;
      if (active) {
        cache.setQueryData(keys.thread(id), rows => appendMessage(rows, { ...event, _id: event.id }));
        client.put(`/messages/${path}/read`).catch(() => cache.invalidateQueries({ queryKey: keys.conversations }));
      }
      updatePreview(cache, { userId: event.senderId, userName: event.senderName }, event, !active);
    };
    socket?.on('message:new', receive);
    return () => socket?.off('message:new', receive);
  }, [socket, cache, client, path, id]);

  return {
    info: profile.data,
    messages: history.data?.rows,
    nextCursor: history.data?.nextCursor,
    error: profile.isError || history.isError,
    retry() {
      if (profile.isError) profile.refetch();
      if (history.isError) history.refetch();
    },
  };
}
