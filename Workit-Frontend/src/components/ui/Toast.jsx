import { CircleAlert, CheckCircle2, Bell, X } from 'lucide-react';
import { useEffect, useState } from 'react';

const Toast = ({ 
  id, 
  type = 'info', 
  title, 
  message, 
  duration = 5000, 
  onClose 
}) => {
  const [paused, setPaused] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    if (paused) return;
    let exit;
    const timer = setTimeout(() => {
      setIsExiting(true);
      exit = setTimeout(() => onClose?.(id), window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 150);
    }, duration);

    return () => { clearTimeout(timer); clearTimeout(exit); };
  }, [duration, id, onClose, paused]);

  function pause() {
    setPaused(true);
    setIsExiting(false);
  }
  const Icon = type === 'error' ? CircleAlert : type === 'bid' ? Bell : CheckCircle2;
  return (
    <div onFocus={pause} onBlur={e => setPaused(e.currentTarget.matches(':hover'))}
      onMouseEnter={pause} onMouseLeave={e => setPaused(e.currentTarget.matches(':focus-within'))}
      role={type === 'error' ? 'alert' : 'status'}
      className={`toast panel flex items-start gap-3 p-4 shadow-xl transition-opacity ${isExiting ? 'opacity-0' : ''}`}>
      <Icon className={type === 'error' ? 'text-rose-300' : 'text-brand'} size={20} />
      <div className="flex-1 min-w-0">
        <strong>{title}</strong>
        <p className="hint">{message}</p>
      </div>
      <button aria-label="Dismiss notification" className="btn btn-ghost btn-icon text-muted" onClick={() => onClose(id)}><X size={18} /></button>
    </div>
  );
};

export default Toast;
