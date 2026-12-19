import { memo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { Empty, Notice, Loading } from '../../components/ui/Feedback';
import Button from '../../components/ui/Button';
import { formatTime } from './formatTime';

function ConversationList({ conversations, loading, listError, retry, selectedUserId, setDeleteConvoConfirm }) {
  const [search, setSearch] = useState('');
  const matches = conversations.filter(row => row.userName?.toLowerCase().includes(search.trim().toLowerCase()));
  const [, setSearchParams] = useSearchParams();
  return (
    <section aria-label="Conversations" className="flex flex-col min-w-0 md:border-r border-line">
      <h2 className="text-base px-4 py-5 border-b border-line">Conversations</h2>
      {conversations.length > 1 && <div className="p-3 border-b border-line">
        <input className="field" type="search" aria-label="Find conversation" placeholder="Find by name" value={search} onChange={e => setSearch(e.target.value)} />
      </div>}
      <div className="overflow-y-auto flex-1" aria-busy={loading}>
        {loading ? <Loading>Loading conversations…</Loading> : listError ? (
          <Notice retry={retry}>Could not load conversations.</Notice>
        ) : conversations.length === 0 ? (
          <Empty title="No conversations yet" action={<Button as={Link} to="/gigs" variant="secondary" size="sm">Browse gigs</Button>}>Open a gig to message its owner.</Empty>
        ) : !matches.length ? <p className="hint p-4" role="status">No matching conversations.</p> : matches.map(convo => (
          <div key={convo.userId} className={`flex items-center hover:bg-white/5 border-b border-line ${selectedUserId === convo.userId ? 'bg-[#223047]' : ''}`}>
            <button className="text-left min-w-0 flex-1 px-4 py-4 focus-visible:-outline-offset-4" aria-current={selectedUserId === convo.userId ? 'true' : undefined}
              onClick={() => setSearchParams({ user: convo.userId })}>
              <span className="flex items-center gap-2">
                <strong className="truncate">{convo.userName}</strong>
                {convo.unreadCount > 0 && <span className="text-xs text-canvas bg-brand rounded-full px-1.5">{convo.unreadCount}</span>}
              </span>
              <span className="block truncate text-muted">{convo.lastMessage}</span>
              {convo.lastMessageTime && <span className="hint">{formatTime(convo.lastMessageTime)}</span>}
            </button>
            <Button variant="ghost" size="icon" className="shrink-0 mr-1 hover:text-rose-300" aria-label={`Delete conversation with ${convo.userName}`} onClick={() => setDeleteConvoConfirm(convo.userId)}>
              <Trash2 size={16} />
            </Button>
          </div>
        ))}
      </div>
    </section>
  );
}

export default memo(ConversationList);
