import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, Bell, CheckCheck, MessageSquare } from 'lucide-react';
import { api } from '../../infrastructure/api.js';
import { formatDateTime } from '../../domain/feedback.js';
import { useAuth } from '../../application/context/AuthContext.jsx';
import { useNotifications } from '../../application/context/NotificationsContext.jsx';
import AlertBanner from '../components/AlertBanner.jsx';
import EmptyState from '../components/EmptyState.jsx';
import LoadingState from '../components/LoadingState.jsx';

function feedbackPathForRole(role, feedbackId) {
  if (!feedbackId) return null;
  if (role === 'admin') return `/admin/feedback/${feedbackId}`;
  if (role === 'teacher') return `/teacher/inbox/${feedbackId}`;
  return `/my-feedback/${feedbackId}`;
}

function iconFor(type, priority) {
  if (priority === 'critical' || priority === 'high') return AlertTriangle;
  if (type === 'feedback_reply' || type === 'feedback_submitted' || type === 'message') {
    return MessageSquare;
  }
  return Bell;
}

export default function AlertsPage({
  title = 'Alerts & notifications',
  subtitle = 'Stay updated with feedback replies, status changes and school notices.',
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { refreshUnread, setUnreadCount } = useNotifications();
  const [items, setItems] = useState(null);
  const [tab, setTab] = useState('unread');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const data = await api.get('/notifications');
      setItems(data.notifications || []);
      await refreshUnread();
    } catch (err) {
      setError(err.message);
      setItems([]);
    }
  }, [refreshUnread]);

  useEffect(() => {
    load();
  }, [load]);

  const unread = useMemo(() => (items || []).filter((n) => !n.isRead), [items]);
  const visible = tab === 'unread' ? unread : items || [];

  async function markAllRead() {
    setBusy(true);
    setError('');
    try {
      await api.post('/notifications/read-all');
      setItems((prev) => (prev || []).map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function openItem(item) {
    if (!item.isRead) {
      try {
        await api.patch(`/notifications/${item.id}/read`);
        setItems((prev) =>
          (prev || []).map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((count) => Math.max(0, count - 1));
      } catch {
        // continue navigation
      }
    }
    const path = feedbackPathForRole(user?.role, item.relatedFeedback);
    if (path) navigate(path);
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="pv-page-title">{title}</h1>
          <p className="mt-1 text-sm text-navy-400">{subtitle}</p>
        </div>
        <button
          type="button"
          className="pv-btn-secondary w-full sm:w-auto"
          onClick={markAllRead}
          disabled={busy || unread.length === 0}
        >
          <CheckCheck className="h-4 w-4" aria-hidden="true" /> Mark all read
        </button>
      </div>

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={() => setTab('unread')}
          className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
            tab === 'unread'
              ? 'bg-navy-800 text-white'
              : 'bg-white text-navy-600 ring-1 ring-cream-200'
          }`}
        >
          Unread ({unread.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('all')}
          className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
            tab === 'all'
              ? 'bg-navy-800 text-white'
              : 'bg-white text-navy-600 ring-1 ring-cream-200'
          }`}
        >
          All notifications
        </button>
      </div>

      <AlertBanner message={error} />

      <div className="mt-5">
        {items === null && !error ? (
          <LoadingState label="Loading notifications…" />
        ) : visible.length ? (
          <ul className="space-y-3">
            {visible.map((item) => {
              const Icon = iconFor(item.type, item.priority);
              const critical = item.priority === 'critical' || item.priority === 'high';
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => openItem(item)}
                    className={`pv-card flex w-full gap-3 text-left transition hover:border-navy-300 ${
                      critical ? 'border-l-4 border-l-crimson' : ''
                    } ${item.isRead ? '' : 'bg-navy-50/40'}`}
                  >
                    <span
                      className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                        critical ? 'bg-crimson-50 text-crimson' : 'bg-navy-50 text-navy-700'
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-navy-900">{item.title}</span>
                        {critical ? (
                          <span className="rounded-full bg-crimson-50 px-2 py-0.5 text-[10px] font-bold uppercase text-crimson">
                            {item.priority}
                          </span>
                        ) : null}
                        {!item.isRead ? (
                          <span className="rounded-full bg-navy-100 px-2 py-0.5 text-[10px] font-semibold text-navy-700">
                            New
                          </span>
                        ) : null}
                      </span>
                      <span className="mt-1 block text-sm text-navy-600">{item.body}</span>
                      <span className="mt-2 block text-xs text-navy-400">
                        {formatDateTime(item.createdAt)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            icon={Bell}
            title={tab === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            description={
              tab === 'unread'
                ? 'You are up to date. Switch to All notifications to review earlier items.'
                : 'Replies, status changes and new feedback alerts will appear here.'
            }
          />
        )}
      </div>

      {user?.role === 'parent' ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="pv-card">
            <p className="text-xs uppercase tracking-wide text-navy-400">Unread</p>
            <p className="mt-1 text-2xl font-bold text-navy-900">{unread.length}</p>
          </div>
          <div className="pv-card">
            <p className="text-xs uppercase tracking-wide text-navy-400">Need help?</p>
            <p className="mt-1 text-sm text-navy-600">
              Open{' '}
              <Link to="/my-feedback" className="font-semibold text-navy-800 underline">
                My feedback
              </Link>{' '}
              to see the full conversation with the school.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
