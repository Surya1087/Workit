import { configureStore } from '@reduxjs/toolkit';
import notifications from './notificationsSlice';
import { readList, writeList } from '../services/accountStorage';

export function createAccountStore(userId) {
  const key = `workit_notifications:${userId}`;
  const items = userId ? readList(key).filter(item => item?.id) : [];
  const store = configureStore({
    reducer: { notifications },
    preloadedState: {
      notifications: { notifications: items, unreadCount: items.filter(item => !item.read).length },
    },
  });
  if (userId) {
    store.subscribe(() => writeList(key, store.getState().notifications.notifications));
  }
  return store;
}
