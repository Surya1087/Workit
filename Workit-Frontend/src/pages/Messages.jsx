import { useDraft } from '../hooks/useDraft';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useSocket } from '../hooks/useSocket';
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
  const socket = useSocket();
  const [interrupted, setInterrupted] = useState(() => socket?.disconnected && !socket?.active);
  useEffect(() => {
    const offline = () => setInterrupted(true);
    const online = () => setInterrupted(false);
    socket?.on('disconnect', offline);
    socket?.on('connect_error', offline);
    socket?.on('connect', online);
    return () => {
      socket?.off('disconnect', offline);
      socket?.off('connect_error', offline);
      socket?.off('connect', online);
    };
  }, [socket]);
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
  const [draft, saveDraft] = useDraft('message:' + selectedUserId);
  const projectId = draft.gigId || searchParams.get('gig') || thread.messages?.at(-1)?.gigId;
  const project = useQuery({
    queryKey: keys.gig(projectId),
    enabled: Boolean(selectedUserId && projectId && /^[a-z0-9_-]+$/i.test(projectId)),
    queryFn: async ({ signal }) => (await client.get('/gigs/' + projectId, { signal })).data.data,
  });
  function updateDraft(id, draft) {
    saveDraft(draft?.messageText ? draft : null, 'message:' + id);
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
      await client.patch(`/messages/${userId}/hide`);
      cache.setQueryData(keys.conversations, rows => rows?.filter(row => row.userId !== userId));
      cache.removeQueries({ queryKey: keys.thread(userId) });
      updateDraft(userId, undefined);
      if (selectedUserId === userId) {
        setSearchParams({}, { replace: true });
        setSelected(null);
      }
      cache.invalidateQueries({ queryKey: keys.conversations });
      setSuccessMessage(`Conversation with ${userName} removed from your inbox`);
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
      <h1 className={inThread ? 'sr-only' : undefined}>Messages</h1>
      {interrupted && <Notice retry={() => socket?.connect()}>Live updates paused. Reconnect to see new messages.</Notice>}
      {successMessage && <Notice success dismiss={() => setSuccessMessage(null)}>{successMessage}</Notice>}
      {deleteError && <Notice dismiss={() => setDeleteError(null)}>{deleteError}</Notice>}
      <div className={'panel chat grid grid-rows-1 overflow-hidden' + (inThread ? ' mobile-thread' : '')}>
        {!inThread && <ConversationList conversations={conversations} selectedUserId={selectedUserId}
          loading={inbox.isPending} listError={inbox.isError} retry={inbox.refetch} setDeleteConvoConfirm={setDeleteConvoConfirm} />}
        {(!mobile || inThread) && <section className="min-w-0 flex flex-col overflow-hidden bg-canvas" aria-label="Conversation">
          <div className="flex items-center gap-2 border-b border-line bg-panel px-3 py-2 min-h-15">
            {mobile && <Button variant="ghost" size="icon" className="shrink-0" aria-label="Back to conversations" onClick={() => setSearchParams({}, { replace: true })}><ArrowLeft size={20} /></Button>}
            {thread.info && <div className="min-w-0">
              <h2 className="text-base truncate">{thread.info.userName}</h2>
              {project.data && <Link className="inline-link block truncate text-sm" to={'/gigs/' + projectId}>{project.data.title}</Link>}
            </div>}
          </div>
          {thread.error ? (
            <Notice retry={thread.retry}>Could not load this conversation.</Notice>
          ) : !selectedUserId ? <p className="m-auto p-4 text-muted">Select a conversation to start messaging.</p> :
            !thread.info || !thread.messages ? <Loading>Loading conversation…</Loading> :
            <>
              <MessageHistory key={selectedUserId} id={selectedUserId} messages={thread.messages} nextCursor={thread.nextCursor} setDeleteError={setDeleteError} />
              <Composer info={thread.info} draft={draft} gigId={project.data?.id} updateDraft={updateDraft} />
            </>}
        </section>}
      </div>
      {target && <Dialog label="Delete conversation" onDismiss={() => setDeleteConvoConfirm(null)}>
        <Confirm title="Delete conversation for you?" label="Delete for me" busy={deletingConvoId === target.userId} onCancel={() => setDeleteConvoConfirm(null)}
          onConfirm={() => handleDeleteConversation(target.userId, target.userName)}>
          Existing messages will disappear from your inbox only. {target.userName} will keep their copy. New messages will still arrive.
        </Confirm>
      </Dialog>}
    </div>
  );
}
