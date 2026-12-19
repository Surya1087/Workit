import { memo, useLayoutEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { MessageCircle, Trash2 } from 'lucide-react';
import { useAuthUser } from '../../hooks/useAuthUser';
import { useApiClient } from '../../hooks/useApiClient';
import { keys } from '../../services/queries';
import Button from '../../components/ui/Button';
import { formatTime } from './formatTime';

function MessageHistory({ id, messages, nextCursor, setDeleteError }) {
  const { authUser } = useAuthUser();
  const { client } = useApiClient();
  const cache = useQueryClient();
  const log = useRef(null);
  const anchor = useRef(null);
  const followLatest = useRef(true);
  const [deletingMessageId, setDeletingMessageId] = useState(null);

  const older = useMutation({
    mutationFn: async before => {
      const { data } = await client.get(`/messages/${encodeURIComponent(id)}`, { params: { before } });
      return data;
    },
    onSuccess(page, before) {
      // Keep the first existing bubble in place as earlier rows are inserted.
      const first = log.current?.querySelector('[data-message]');
      if (first) anchor.current = { first, top: first.offsetTop };
      cache.setQueryData(keys.thread(id), history => {
        if (!history || history.nextCursor !== before) return history;
        const ids = new Set(history.rows.map(row => row._id));
        const previous = page.data.filter(row => !ids.has(row._id));
        return { rows: [...previous, ...history.rows], nextCursor: page.nextCursor };
      });
    },
  });

  useLayoutEffect(() => {
    const panel = log.current;
    const previous = anchor.current;
    if (previous?.first.isConnected) {
      panel.scrollTop += previous.first.offsetTop - previous.top;
    } else if (followLatest.current) {
      panel.scrollTop = panel.scrollHeight;
    }
    anchor.current = null;
  }, [messages, nextCursor]);

  const handleDeleteMessage = async messageId => {
    setDeletingMessageId(messageId);
    try {
      await client.delete(`/messages/${id}/${messageId}`);
      cache.setQueryData(keys.thread(id), history => history && ({
        ...history, rows: history.rows.filter(row => row._id !== messageId),
      }));
      cache.invalidateQueries({ queryKey: keys.conversations });
    } catch {
      setDeleteError('Could not delete the message. Try deleting it again.');
    } finally {
      setDeletingMessageId(null);
    }
  };

  return (
    <div ref={log} className="relative flex-1 overflow-y-auto [overflow-anchor:none] p-3 sm:p-5 space-y-4"
      role="log" aria-label="Message history" onScroll={({ currentTarget: panel }) => {
        followLatest.current = panel.scrollHeight - panel.scrollTop - panel.clientHeight < 48;
      }}>
      {nextCursor && <div className="text-center">
        {older.isError && <p role="alert" className="text-sm text-rose-300">Couldn’t load earlier messages.</p>}
        <Button variant="secondary" size="sm" disabled={older.isPending} onClick={() => older.mutate(nextCursor)}>
          {older.isPending ? 'Loading…' : older.isError ? 'Retry' : 'Load older messages'}
        </Button>
      </div>}
      {!nextCursor && !messages.length && <div className="grid justify-items-center gap-3 text-center py-10">
        <MessageCircle aria-hidden="true" size={40} className="text-brand" strokeWidth={1.5} />
        <p className="text-muted max-w-60">Send a message to start the conversation.</p>
      </div>}
      {messages.map(msg => {
        const sender = msg.senderId?._id || msg.senderId?.id || msg.senderId;
        const own = String(sender) === String(authUser.id);
        return (
          <div data-message key={msg._id} className={`flex items-end gap-1 group ${own ? 'flex-row-reverse' : ''}`}>
            <div className={`min-w-0 max-w-[80%] sm:max-w-[70%] rounded-2xl px-4 py-2.5 ${own ? 'bg-[#303760] rounded-br-sm' : 'bg-panel rounded-bl-sm'}`}>
              <p className="whitespace-pre-wrap">{msg.content}</p>
              <p className="mt-1 text-xs text-slate-300">{formatTime(msg.createdAt)}{own && (msg.read ? ' · Read' : ' · Sent')}</p>
            </div>
            {own && <Button variant="ghost" size="icon" aria-label="Delete message" disabled={deletingMessageId === msg._id}
              className="text-rose-300 lg:opacity-0 group-hover:opacity-100 focus-visible:opacity-100" onClick={() => handleDeleteMessage(msg._id)}>
              <Trash2 size={16} />
            </Button>}
          </div>
        );
      })}
    </div>
  );
}

export default memo(MessageHistory);
