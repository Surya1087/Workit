import { useQueryClient } from '@tanstack/react-query';
import { Send } from 'lucide-react';
import Button from '../../components/ui/Button';
import { useLayoutEffect, useRef } from 'react';
import { useApiClient } from '../../hooks/useApiClient';
import { keys } from '../../services/queries';
import { appendMessage, updatePreview } from './useInbox';

// Keep pending sends with their recipient even if the user switches threads.
export default function Composer({ info, draft, updateDraft, gigId }) {
  const id = info.userId;
  const { client } = useApiClient();
  const cache = useQueryClient();
  const { messageText = '', sending, error } = draft ?? {};

  const input = useRef(null);
  useLayoutEffect(() => {
    input.current.style.height = 'auto';
    input.current.style.height = input.current.scrollHeight + 2 + 'px';
  }, [messageText]);

  const handleSendMessage = async () => {
    if (!messageText.trim() || sending) return;
    updateDraft(id, { messageText, gigId, sending: true });
    try {
      const response = await client.post('/messages', { receiverId: id, content: messageText, gigId });
      const data = response.data.data;
      const message = { ...data, _id: data.id || data._id };
      updateDraft(id, undefined);
      cache.setQueryData(keys.thread(id), rows => appendMessage(rows, message));
      updatePreview(cache, info, message);
    } catch (err) {
      updateDraft(id, { messageText, gigId, error: err.response?.data?.error || 'Message not sent. Try again.' });
    }
  };

  return (
    <form className="bg-panel border-t border-line p-3 sm:p-4" onSubmit={e => { e.preventDefault(); handleSendMessage(); }}>
      {error && <p role="alert" className="mb-2 text-sm text-rose-300">{error}</p>}
      <div className="flex items-end gap-2">
        <textarea ref={input} rows={1} className="field max-h-[min(9rem,24dvh)] resize-none" aria-label="Message"
          onKeyDown={event => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && !window.matchMedia('(pointer: coarse)').matches) {
              event.preventDefault();
              event.currentTarget.form.requestSubmit();
            }
          }} placeholder="Write a message" value={messageText} maxLength={5000} disabled={sending} onChange={e => updateDraft(id, { gigId, messageText: e.target.value })} />
        <Button type="submit" disabled={!messageText.trim() || sending}>
          <Send size={17} /><span className="max-sm:sr-only">{sending ? 'Sending…' : error ? 'Retry' : 'Send'}</span>
        </Button>
      </div>
    </form>
  );
}
