import { CircleAlert, CheckCircle2, Inbox, LoaderCircle, X } from 'lucide-react';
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
      <Inbox className="text-muted" size={30} />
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
