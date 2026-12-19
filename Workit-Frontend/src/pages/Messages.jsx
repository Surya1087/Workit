import { useState, useSyncExternalStore } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useApiClient } from '../hooks/useApiClient';
import { keys } from '../services/queries';
import Dialog from '../components/ui/Dialog';
import Button from '../components/ui/Button';
import { Notice, Loading, Confirm } from '../components/ui/Feedback';
import { useConversations, useThread } from '../features/messages/useInbox';
import ConversationList from '../features/messages/ConversationList';
import MessageHistory from '../features/messages/MessageHistory';
import Composer from '../features/messages/Composer';

const compact = window.matchMedia('(width < 48rem)');
function subscribe(listener) {
  compact.addEventListener('change', listener);
  return () => compact.removeEventListener('change', listener);
}

export default function Messages() {
  const mobile = useSyncExternalStore(subscribe, () => compact.matches);
  const { client } = useApiClient();
  const cache = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const inbox = useConversations();
  const conversations = inbox.data ?? [];
  const [selected, setSelected] = useState(null);
  if (!mobile && !selected && conversations.length) setSelected(conversations[0].userId);
  const selectedUserId = searchParams.get('user') || (mobile ? null : selected);
  const thread = useThread(selectedUserId);
  const [drafts, setDrafts] = useState({});
  function updateDraft(id, draft) {
    setDrafts(previous => ({ ...previous, [id]: draft }));
  }
  const [deletingConvoId, setDeletingConvoId] = useState(null);
  const [deleteConvoConfirm, setDeleteConvoConfirm] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const target = conversations.find(c => c.userId === deleteConvoConfirm);
  const inThread = mobile && selectedUserId;

  const handleDeleteConversation = async (userId, userName) => {
    setDeletingConvoId(userId);
    try {
      await client.delete(`/messages/${userId}`);
      cache.setQueryData(keys.conversations, rows => rows?.filter(row => row.userId !== userId));
      cache.removeQueries({ queryKey: keys.thread(userId) });
      updateDraft(userId, undefined);
      if (selectedUserId === userId) {
        setSearchParams({}, { replace: true });
        setSelected(null);
      }
      setSuccessMessage(`Conversation with ${userName} deleted`);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch {
      setDeleteError('Could not delete the conversation. Try deleting it again.');
    } finally {
      setDeleteConvoConfirm(null);
      setDeletingConvoId(null);
    }
  };

  return (
    <div className="space-y-4">
      <h1>Messages</h1>
      {successMessage && <Notice success dismiss={() => setSuccessMessage(null)}>{successMessage}</Notice>}
      {deleteError && <Notice dismiss={() => setDeleteError(null)}>{deleteError}</Notice>}
      <div className="panel chat grid grid-rows-1 overflow-hidden">
        {!inThread && <ConversationList conversations={conversations} selectedUserId={selectedUserId}
          loading={inbox.isPending} listError={inbox.isError} retry={inbox.refetch} setDeleteConvoConfirm={setDeleteConvoConfirm} />}
        {(!mobile || inThread) && <section className="min-w-0 flex flex-col overflow-hidden bg-canvas" aria-label="Conversation">
          <div className="flex items-center gap-2 border-b border-line bg-panel px-3 py-2 min-h-15">
            {mobile && <Button variant="ghost" size="icon" className="shrink-0" aria-label="Back to conversations" onClick={() => setSearchParams({}, { replace: true })}><ArrowLeft size={20} /></Button>}
            {thread.info && <div className="min-w-0">
              <h2 className="text-base truncate">{thread.info.userName}</h2>
              <p className="hint truncate">{thread.info.userEmail}</p>
            </div>}
          </div>
          {thread.error ? (
            <Notice retry={thread.retry}>Could not load this conversation.</Notice>
          ) : !selectedUserId ? <p className="m-auto p-4 text-muted">Select a conversation to start messaging.</p> :
            !thread.info || !thread.messages ? <Loading>Loading conversation…</Loading> :
            <>
              <MessageHistory key={selectedUserId} id={selectedUserId} messages={thread.messages} nextCursor={thread.nextCursor} setDeleteError={setDeleteError} />
              <Composer info={thread.info} draft={drafts[selectedUserId]} updateDraft={updateDraft} />
            </>}
        </section>}
      </div>
      {target && <Dialog label="Delete conversation" onDismiss={() => setDeleteConvoConfirm(null)}>
        <Confirm title="Delete conversation?" label="Delete" busy={deletingConvoId === target.userId} onCancel={() => setDeleteConvoConfirm(null)}
          onConfirm={() => handleDeleteConversation(target.userId, target.userName)}>
          This permanently removes all messages with {target.userName} for both participants.
        </Confirm>
      </Dialog>}
    </div>
  );
}
