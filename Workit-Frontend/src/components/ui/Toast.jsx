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
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    let exit;
    const timer = setTimeout(() => {
      setIsExiting(true);
      exit = setTimeout(() => onClose?.(id), 300);
    }, duration);

    return () => { clearTimeout(timer); clearTimeout(exit); };
  }, [duration, id, onClose]);

  const Icon = type === 'error' ? CircleAlert : type === 'bid' ? Bell : CheckCircle2;
  return (
    <div role={type === 'error' ? 'alert' : 'status'}
      className={`panel flex items-start gap-3 p-4 shadow-xl transition-opacity ${isExiting ? 'opacity-0' : ''}`}>
      <Icon className={type === 'error' ? 'text-rose-300' : 'text-brand'} size={20} />
      <div className="flex-1 min-w-0">
        <strong>{title}</strong>
        <p className="hint">{message}</p>
      </div>
      <button aria-label="Dismiss notification" className="text-muted p-1" onClick={() => onClose(id)}><X size={18} /></button>
    </div>
  );
};

export default Toast;
