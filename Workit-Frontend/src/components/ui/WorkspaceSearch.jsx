import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import Dialog from './Dialog';
import Button from './Button';

export default function WorkspaceSearch({ links }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState('');
  const matches = [...links, ['/gigs/new', 'Post a gig']].filter(([, label]) =>
    label.toLowerCase().includes(term.trim().toLowerCase()));
  const close = () => { setOpen(false); setTerm(''); };
  return <>
    <Button variant="ghost" size="icon" aria-label="Search workspace" title="Find a workspace page" onClick={() => setOpen(true)}>
      <Search size={19} />
    </Button>
    {open && <Dialog label="Search workspace" onDismiss={close}>
      <form className="inset" onSubmit={event => {
        event.preventDefault();
        if (matches.length) {
          navigate(matches[0][0]);
          close();
        }
      }}>
        <div className="actions justify-between mb-3">
          <label htmlFor="workspace">Find a workspace page</label>
          <Button variant="ghost" size="icon" aria-label="Close search" onClick={close}><X size={18} /></Button>
        </div>
        <input id="workspace" placeholder="Try Messages or Your bids" className="field mb-2" data-initial-focus value={term} onChange={event => setTerm(event.target.value)} />
        {matches.map(([to, label]) => <Link className="nav-link" key={to} to={to} onClick={close}>{label}</Link>)}
        {!matches.length && <p className="hint" role="status">No matching pages.</p>}
      </form>
    </Dialog>}
  </>;
}
