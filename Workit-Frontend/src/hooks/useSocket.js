import { useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { useDispatch } from 'react-redux';
import { io } from 'socket.io-client';
import { addNotification } from '../store/notificationsSlice';
import { env } from '../config/env';
import { useAuthUser } from './useAuthUser';

let sharedSocket = null;
let sharedUserId = null;
let connectionPromise = null;

const notifyBrowser = (title, body, tag) => {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, { body, tag });
  }
};

const installListeners = (socket, dispatch) => {
  socket.on('bid:received', (data) => {
    const message = `${data.freelancerName} bid $${data.bidPrice} on "${data.gigTitle}"`;
    dispatch(addNotification({
      type: 'bid_received',
      title: 'New Bid Received! 💰',
      message,
      gigId: data.gigId,
      bidId: data.bidId,
    }));
    window.__toastContainer?.addToast({
      type: 'bid',
      title: 'New Bid Received! 💰',
      message,
      duration: 6000,
    });
    notifyBrowser('New Bid Received! 💰', message, `bid-${data.bidId}`);
  });

  socket.on('bid:hired', (data) => {
    const message = `You have been hired for "${data.gigTitle}"`;
    dispatch(addNotification({
      type: 'bid_hired',
      title: 'You Got Hired! 🎉',
      message,
      gigId: data.gigId,
      bidId: data.bidId,
    }));
    window.__toastContainer?.addToast({
      type: 'hired',
      title: 'You Got Hired! 🎉',
      message,
      duration: 6000,
    });
    notifyBrowser('You Got Hired! 🎉', message, `hired-${data.bidId}`);
  });
};

export const useSocket = () => {
  const dispatch = useDispatch();
  const { getToken } = useAuth();
  const { authUser } = useAuthUser();
  const [socket, setSocket] = useState(sharedSocket);
  const userId = authUser?.id;

  useEffect(() => {
    let cancelled = false;

    if (!userId) {
      if (sharedSocket) sharedSocket.disconnect();
      sharedSocket = null;
      sharedUserId = null;
      connectionPromise = null;
      queueMicrotask(() => setSocket(null));
      return undefined;
    }

    const connect = async () => {
      if (sharedSocket && sharedUserId === userId) {
        if (!cancelled) setSocket(sharedSocket);
        return;
      }

      if (!connectionPromise) {
        connectionPromise = (async () => {
          const token = await getToken();
          const socketUrl = env.apiBaseUrl?.replace(/\/api\/?$/, '') || 'http://localhost:3001';
          const nextSocket = io(socketUrl, {
            auth: { token },
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionDelay: 1000,
            reconnectionAttempts: 5,
          });

          sharedSocket = nextSocket;
          sharedUserId = userId;
          installListeners(nextSocket, dispatch);
          return nextSocket;
        })().finally(() => {
          connectionPromise = null;
        });
      }

      const connectedSocket = await connectionPromise;
      if (!cancelled) setSocket(connectedSocket);
    };

    connect().catch((error) => {
      if (!cancelled) console.error('Socket connection error:', error);
    });

    return () => {
      cancelled = true;
    };
  }, [dispatch, getToken, userId]);

  return socket;
};
