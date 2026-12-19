import { useQueryClient } from '@tanstack/react-query';
import { Send } from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { useApiClient } from '../../hooks/useApiClient';
import { keys } from '../../services/queries';
import { appendMessage, updatePreview } from './useInbox';

// Keep pending sends with their recipient even if the user switches threads.
export default function Composer({ info, draft, updateDraft }) {
  const id = info.userId;
  const { client } = useApiClient();
  const cache = useQueryClient();
  const { messageText = '', sending, error } = draft ?? {};

  const handleSendMessage = async () => {
    if (!messageText.trim() || sending) return;
    updateDraft(id, { messageText, sending: true });
    try {
      const response = await client.post('/messages', { receiverId: id, content: messageText });
      const data = response.data.data;
      const message = { ...data, _id: data.id || data._id };
      updateDraft(id, undefined);
      cache.setQueryData(keys.thread(id), rows => appendMessage(rows, message));
      updatePreview(cache, info, message);
    } catch (err) {
      updateDraft(id, { messageText, error: err.response?.data?.error || 'Message not sent. Try again.' });
    }
  };

  return (
    <form className="bg-panel border-t border-line p-3 sm:p-4" onSubmit={e => { e.preventDefault(); handleSendMessage(); }}>
      {error && <p role="alert" className="mb-2 text-sm text-rose-300">{error}</p>}
      <div className="flex gap-2">
        <Input aria-label="Message" placeholder="Write a message" value={messageText} maxLength={5000} disabled={sending} onChange={e => updateDraft(id, { messageText: e.target.value })} />
        <Button type="submit" disabled={!messageText.trim() || sending}>
          <Send size={17} /><span className="max-sm:sr-only">{sending ? 'Sending…' : error ? 'Retry' : 'Send'}</span>
        </Button>
      </div>
    </form>
  );
}
