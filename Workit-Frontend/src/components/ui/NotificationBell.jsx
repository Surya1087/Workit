import Dialog from './Dialog';
import { Confirm } from './Feedback';
import { useState, useRef, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  markAsRead,
  markAllAsRead,
  clearNotification,
  clearAllNotifications,
} from '../../store/notificationsSlice';

const formatTimestamp = (timestamp) => {
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now - date;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
};

export const NotificationBell = ({ onOpen }) => {
  const [confirmClear, setConfirmClear] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const bell = useRef(null);
  const dropdownRef = useRef(null);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { notifications, unreadCount } = useSelector((state) => state.notifications);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!confirmClear && dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, confirmClear]);

  const handleToggle = () => {
    if (!isOpen) onOpen?.();
    setIsOpen(!isOpen);
  };

  const handleNotificationClick = (notification) => {
    if (!notification.read) {
      dispatch(markAsRead(notification.id));
    }

    if (notification.gigId) {
      navigate(`/gigs/${notification.gigId}`);
      setIsOpen(false);
    }
  };

  const handleMarkAllRead = () => {
    bell.current.focus();
    dispatch(markAllAsRead());
  };

  const handleClearAll = () => {
    dispatch(clearAllNotifications());
    setConfirmClear(false);
    setIsOpen(false);
    requestAnimationFrame(() => bell.current?.focus());
  };

  const handleDeleteNotification = (e, notificationId) => {
    e.stopPropagation();
    bell.current.focus();
    dispatch(clearNotification(notificationId));
  };

  return (
    <div className="md:relative" ref={dropdownRef} onBlur={event => {
      if (!confirmClear && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
    }} onKeyDown={event => {
      if (event.key === 'Escape' && !confirmClear) {
        setIsOpen(false);
        bell.current.focus();
      }
    }}>
      {confirmClear && <Dialog label="Clear notifications" onDismiss={() => setConfirmClear(false)}>
        <Confirm title="Clear notifications?" label="Clear all" onCancel={() => setConfirmClear(false)} onConfirm={handleClearAll}>
          This removes all notifications for this account on this device.
        </Confirm>
      </Dialog>}
      {/* Bell Button */}
      <button
        ref={bell}
        onClick={handleToggle}
        className="relative grid size-11 place-items-center text-muted hover:text-white transition-colors rounded-full hover:bg-zinc-800"
        aria-expanded={isOpen}
        aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-rose-700 rounded-full">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="notifications absolute right-0 top-full mt-2 w-full sm:w-96 bg-panel border border-line rounded-lg shadow-2xl z-50">
          {/* Header */}
          <div className="flex items-center justify-between flex-wrap gap-2 px-4 py-3 border-b border-line">
            <h3 className="font-semibold text-white text-sm">Notifications</h3>
            {notifications.length > 0 && (
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="min-h-11 text-sm text-muted hover:text-white transition-colors"
                  >
                    Mark all read
                  </button>
                )}
                <button
                  onClick={() => setConfirmClear(true)}
                  className="min-h-11 text-sm text-muted hover:text-red-400 transition-colors"
                >
                  Clear all
                </button>
              </div>
            )}
          </div>

          {/* Notification List */}
          <div className="divide-y divide-line">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-muted text-sm">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="48"
                  height="48"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="mx-auto mb-2 text-zinc-700"
                >
                  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                </svg>
                <p>No notifications yet</p>
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`px-4 py-3 border-b border-line transition-colors ${
                    notification.read
                      ? 'bg-panel hover:bg-zinc-800'
                      : 'bg-zinc-800 hover:bg-zinc-700'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button type="button" onClick={() => handleNotificationClick(notification)} className="flex-1 min-w-0 text-left">
                      <span className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-sm text-white truncate">
                          {!notification.read && <span className="sr-only">Unread </span>}{notification.title}
                        </span>
                        {!notification.read && (
                          <span className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0" />
                        )}
                      </span>
                      <span className="text-xs text-muted line-clamp-2">
                        {notification.message}
                      </span>
                      <span className="block text-xs text-muted mt-1">
                        {formatTimestamp(notification.timestamp)}
                      </span>
                    </button>
                    <button
                      onClick={(e) => handleDeleteNotification(e, notification.id)}
                      className="grid size-11 place-items-center text-muted hover:text-rose-300 transition-colors flex-shrink-0"
                      aria-label={`Delete notification: ${notification.title}`}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M18 6 6 18" />
                        <path d="m6 6 12 12" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
