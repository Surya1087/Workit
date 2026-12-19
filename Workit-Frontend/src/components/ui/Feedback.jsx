import { CircleAlert, CheckCircle2, LoaderCircle, X } from 'lucide-react';
import Button from './Button';

export function Loading({ children }) {
  return <p role="status" className="flex justify-center items-center gap-2 p-6 text-muted"><LoaderCircle className="animate-spin text-brand" size={19} />{children}</p>;
}

export function Notice({ children, success, retry, dismiss }) {
  const Icon = success ? CheckCircle2 : CircleAlert;
  return (
    <div role={success ? 'status' : 'alert'} className={`notice ${success ? 'text-emerald-200 border-emerald-900 bg-emerald-950/40' : 'text-rose-200 border-rose-900 bg-rose-950/30'}`}>
      <Icon size={18} />
      <p className="flex-1 min-w-24">{children}</p>
      {retry && <button className="underline" onClick={retry} type="button">Retry</button>}
      {dismiss && <button onClick={dismiss} type="button" aria-label="Dismiss"><X size={18} /></button>}
    </div>
  );
}

export function Empty({ title, children, action }) {
  return (
    <div className="grid justify-items-center text-center gap-3 py-10 px-3">
      <svg width="112" height="76" viewBox="0 0 112 76" fill="none" aria-hidden="true" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
        <ellipse cx="56" cy="68" rx="36" ry="4" fill="#1a1c2b" />
        <g transform="rotate(-12 48 38)" stroke="#777fca">
          <rect x="26" y="11" width="44" height="49" rx="7" fill="#252843" />
          <path d="M36 23h22M36 31h15" />
        </g>
        <g transform="rotate(8 64 42)" stroke="currentColor" className="text-brand">
          <rect x="42" y="21" width="44" height="43" rx="7" fill="#303457" />
          <path d="M52 34h23M52 42h16M52 50h9" />
        </g>
        <path d="m87 12 4-6m2 13 7-2M16 44h-6m8 6-4 4" stroke="#97ebdc" />
      </svg>
      <h3>{title}</h3>
      <p className="text-muted max-w-md">{children}</p>
      {action}
    </div>
  );
}

export function Confirm({ title, children, onCancel, onConfirm, label, busy, variant = 'danger', cancelLabel = 'Cancel' }) {
  return <div className="inset space-y-5">
    <h2>{title}</h2>
    <p className="text-muted">{children}</p>
    <div className="actions justify-end">
      <Button variant="secondary" onClick={onCancel}>{cancelLabel}</Button>
      <Button variant={variant} disabled={busy} onClick={onConfirm}>{busy ? 'Please wait…' : label}</Button>
    </div>
  </div>;
}
