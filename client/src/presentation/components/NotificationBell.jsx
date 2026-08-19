import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { api } from '../../infrastructure/api.js';
import { formatDateTime } from '../../domain/feedback.js';
import { useAuth } from '../../application/context/AuthContext.jsx';
import { useNotifications } from '../../application/context/NotificationsContext.jsx';

function feedbackPathForRole(role, feedbackId) {
  if (!feedbackId) return null;
  if (role === 'admin') return `/admin/feedback/${feedbackId}`;
  if (role === 'teacher') return `/teacher/inbox/${feedbackId}`;
  return `/my-feedback/${feedbackId}`;
}

export default function NotificationBell({ alertsPath }) {
  const { user } = useAuth();
  const { unreadCount, refreshUnread, setUnreadCount } = useNotifications();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const panelRef = useRef(null);

  useEffect(() => {
    function onClick(event) {
      if (panelRef.current && !panelRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  async function loadPreview() {
    setLoading(true);
    try {
      const data = await api.get('/notifications');
      setItems((data.notifications || []).slice(0, 6));
      await refreshUnread();
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next) await loadPreview();
  }

  async function openItem(item) {
    if (!item.isRead) {
      try {
        await api.patch(`/notifications/${item.id}/read`);
        setUnreadCount((count) => Math.max(0, count - 1));
        setItems((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
        );
      } catch {
        // still navigate
      }
    }
    setOpen(false);
    const path = feedbackPathForRole(user?.role, item.relatedFeedback) || alertsPath;
    navigate(path);
  }

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={toggle}
        className="relative rounded-lg p-2 text-navy-600 hover:bg-cream"
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {unreadCount > 0 ? (
          <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-crimson px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 z-30 mt-2 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-cream-200 bg-white shadow-panel">
          <div className="flex items-center justify-between border-b border-cream-200 px-3 py-2.5">
            <p className="text-sm font-semibold text-navy-900">Notifications</p>
            <Link
              to={alertsPath}
              onClick={() => setOpen(false)}
              className="text-xs font-semibold text-navy-600 hover:underline"
            >
              View all
            </Link>
          </div>

          <div className="max-h-80 overflow-y-auto">
            {loading ? (
              <p className="px-3 py-6 text-center text-xs text-navy-400">Loading…</p>
            ) : items.length ? (
              <ul>
                {items.map((item) => (
                  <li key={item.id} className="border-b border-cream-200 last:border-0">
                    <button
                      type="button"
                      onClick={() => openItem(item)}
                      className={`w-full px-3 py-3 text-left hover:bg-cream/70 ${
                        item.isRead ? '' : 'bg-navy-50/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-navy-900">{item.title}</p>
                        {!item.isRead ? (
                          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-crimson" />
                        ) : null}
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-navy-500">{item.body}</p>
                      <p className="mt-1 text-[11px] text-navy-400">
                        {formatDateTime(item.createdAt)}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-3 py-6 text-center text-xs text-navy-400">
                No notifications yet
              </p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
