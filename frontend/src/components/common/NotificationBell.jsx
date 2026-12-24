import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CalendarCheck, Clock, CreditCard, CheckCheck } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import useAutoSync from '../../hooks/useAutoSync';

const formatTimeAgo = (isoDate) => {
  if (!isoDate) return '';
  const diffMin = Math.floor((Date.now() - new Date(isoDate).getTime()) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(isoDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

const NotificationBell = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const ref = useRef(null);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore silent polling errors
    }
  }, [user]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useAutoSync(loadNotifications, 15000, Boolean(user));

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleOpenItem = async (notif) => {
    if (!notif.isRead) {
      try {
        await api.patch(`/notifications/${notif._id}/read`);
        setNotifications((prev) =>
          prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // ignore
      }
    }
    setOpen(false);
    if (notif.link) {
      navigate(user?.role === 'ADMIN' ? '/admin/bookings' : notif.link);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  if (!user) return null;

  const getIcon = (type) => {
    if (type === 'REMINDER') return <Clock className="w-4 h-4 text-amber-600" />;
    if (type === 'PAYMENT') return <CreditCard className="w-4 h-4 text-secondary" />;
    return <CalendarCheck className="w-4 h-4 text-primary" />;
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((p) => !p);
          if (!open) loadNotifications();
        }}
        title="Notifications & Appointment Reminders"
        aria-label="Notifications"
        aria-expanded={open}
        className={`relative h-10 w-10 rounded-full border flex items-center justify-center transition ${
          open
            ? 'border-primary bg-primary-light text-primary'
            : 'border-slate-200 bg-white text-ink-muted hover:bg-slate-50 hover:text-ink'
        }`}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center shadow">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-slate-200 shadow-xl z-50 overflow-hidden animate-scale-in">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-surface">
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-ink">Notifications</p>
              {unreadCount > 0 && (
                <span className="rounded-full bg-primary-light px-2 py-0.5 text-[11px] font-bold text-primary">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <CheckCheck className="w-3.5 h-3.5" /> Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-sm text-ink-muted">
                No notifications yet. Appointment confirmations and reminders will appear here.
              </div>
            ) : (
              notifications.map((n) => (
                <button
                  key={n._id}
                  type="button"
                  onClick={() => handleOpenItem(n)}
                  className={`w-full text-left px-4 py-3.5 flex items-start gap-3 hover:bg-slate-50 transition ${
                    !n.isRead ? 'bg-emerald-50/40' : 'bg-white'
                  }`}
                >
                  <div
                    className={`mt-0.5 h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                      n.type === 'REMINDER'
                        ? 'bg-amber-50'
                        : n.type === 'PAYMENT'
                        ? 'bg-secondary-light'
                        : 'bg-primary-light'
                    }`}
                  >
                    {getIcon(n.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-ink truncate">{n.title}</p>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {formatTimeAgo(n.createdAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted leading-relaxed">{n.message}</p>
                  </div>
                  {!n.isRead && (
                    <span className="mt-2 h-2 w-2 rounded-full bg-primary shrink-0" />
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;