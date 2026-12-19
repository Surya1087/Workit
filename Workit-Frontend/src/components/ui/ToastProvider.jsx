import { useCallback, useRef, useState } from 'react';
import { ToastContext } from '../../hooks/useToast';
import Toast from './Toast';

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const sequence = useRef(0);
  const notify = useCallback(toast => {
    const id = ++sequence.current;
    setToasts(prev => [...prev, { ...toast, id }]);
  }, []);
  const remove = useCallback(id => setToasts(prev => prev.filter(t => t.id !== id)), []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="fixed bottom-4 max-lg:bottom-[calc(5.25rem+env(safe-area-inset-bottom))] right-4 z-50 flex flex-col gap-3 w-[calc(100%-2rem)] max-w-sm pointer-events-none">
        {toasts.map(toast => (
          <div key={toast.id} className="pointer-events-auto">
            <Toast {...toast} onClose={remove} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
