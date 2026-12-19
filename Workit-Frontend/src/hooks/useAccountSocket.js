import { useEffect, useMemo } from 'react';
import { useDispatch } from 'react-redux';
import { useAuth } from '@clerk/clerk-react';
import { useQueryClient } from '@tanstack/react-query';
import { io } from 'socket.io-client';
import { addNotification } from '../store/notificationsSlice';
import { env } from '../config/env';
import { invalidateGig, keys } from '../services/queries';
import { useToast } from './useToast';

export function useAccountSocket() {
  const dispatch = useDispatch();
  const notify = useToast();
  const cache = useQueryClient();
  const { getToken } = useAuth();
  const socket = useMemo(() => io(new URL(env.apiBaseUrl, window.location.origin).origin, {
    autoConnect: false,
    auth: callback => getToken().then(token => callback({ token })).catch(() => callback({})),
    reconnectionAttempts: 5,
  }), [getToken]);

  useEffect(() => {
    function announce(data, type, title, message) {
      const { gigId, bidId } = data;
      dispatch(addNotification({ type, title, message, gigId, bidId }));
      notify({ type: type === 'bid_received' ? 'bid' : 'hired', title, message, duration: 6000 });
      if (window.Notification?.permission === 'granted') {
        try {
          new Notification(title, { body: message, icon: '/workit.svg', tag: `${type}-${bidId}` });
        } catch {
          // Some mobile browsers support notifications only through a service worker.
        }
      }
    }
    const onReceived = data => {
      cache.invalidateQueries({ queryKey: ['overview'] });
      cache.invalidateQueries({ queryKey: keys.gig(data.gigId) });
      announce(data, 'bid_received', 'New bid received',
        `${data.freelancerName} bid $${data.bidPrice} on "${data.gigTitle}"`);
    };
    const onHired = data => {
      invalidateGig(cache, data.gigId);
      announce(data, 'bid_hired', 'You were hired', `You have been hired for "${data.gigTitle}"`);
    };
    const onRejected = data => invalidateGig(cache, data.gigId);
    const onMessage = event => {
      if (cache.getQueryState(['overview']) && window.location.pathname === '/dashboard') {
        cache.invalidateQueries({ queryKey: keys.conversations });
      }
      // Mounted threads handle live updates directly.
      for (const queryKey of [keys.conversations, keys.thread(event.senderId)]) {
        cache.invalidateQueries({ queryKey, type: 'inactive' });
      }
    };
    const onReconnect = () => cache.invalidateQueries({ predicate: q => q.queryKey[0] !== 'account' });
    const onError = error => console.error('Socket connection error:', error);
    socket.on('message:new', onMessage);
    socket.on('connect_error', onError);
    socket.on('bid:received', onReceived);
    socket.on('bid:hired', onHired);
    socket.on('bid:rejected', onRejected);
    socket.io.on('reconnect', onReconnect);
    socket.connect();
    return () => {
      socket.off('message:new', onMessage);
      socket.off('connect_error', onError);
      socket.off('bid:received', onReceived);
      socket.off('bid:hired', onHired);
      socket.off('bid:rejected', onRejected);
      socket.io.off('reconnect', onReconnect);
      socket.disconnect();
    };
  }, [socket, dispatch, cache, notify]);
  return socket;
}
