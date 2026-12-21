import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

export default function Dialog({ label, onDismiss, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    dialog.querySelector('[data-initial-focus]')?.focus();
    return () => dialog.close();
  }, []);

  return createPortal(
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={event => { event.preventDefault(); onDismiss(); }}
      onClick={event => {
        event.stopPropagation();
        if (event.target === event.currentTarget) onDismiss();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-panel bg-panel border border-line text-ink max-h-[90dvh] overflow-y-auto backdrop:bg-black/70"
    >
      {children}
    </dialog>,
    document.body,
  );
}
