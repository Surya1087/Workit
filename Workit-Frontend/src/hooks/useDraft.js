import { useSyncExternalStore } from 'react';
import { useAuthUser } from './useAuthUser';

// One synchronous store per signed-in account. A pending send can finish
// after switching routes. Only draft content is restored after a reload.
export function createDraftStore(userId) {
  const values = new Map();
  const listeners = new Set();
  const key = name => 'workit:draft:' + userId + ':' + name;
  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    read(name) {
      if (!values.has(name)) {
        let value;
        try { value = JSON.parse(sessionStorage.getItem(key(name))); }
        catch { /* Storage may be blocked. */ }
        values.set(name, value || {});
      }
      return values.get(name);
    },
    save(name, value) {
      values.set(name, value || {});
      try {
        if (!value) sessionStorage.removeItem(key(name));
        else {
          const content = { ...value };
          delete content.sending;
          delete content.error;
          sessionStorage.setItem(key(name), JSON.stringify(content));
        }
      } catch { /* Keep the in-memory copy when storage is unavailable. */ }
      listeners.forEach(listener => listener());
    },
  };
}

export function useDraft(name) {
  const { drafts } = useAuthUser();
  const data = useSyncExternalStore(drafts.subscribe, () => drafts.read(name));
  return [data, (value, target = name) => drafts.save(target, value)];
}
