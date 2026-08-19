import { useCallback, useEffect, useState } from 'react';
import { Bell, Loader2, Send, Trash2 } from 'lucide-react';
import { api } from '../../../infrastructure/api.js';
import { formatDateTime } from '../../../domain/feedback.js';
import AlertBanner from '../../components/AlertBanner.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import LoadingState from '../../components/LoadingState.jsx';

const EMPTY_FORM = {
  title: '',
  body: '',
  audience: 'parents',
  priority: 'normal',
};

const AUDIENCE_LABELS = {
  parents: 'All parents',
  teachers: 'All teachers',
  parents_and_teachers: 'Parents and teachers',
};

export default function AdminAlertsPage() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [alerts, setAlerts] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [sending, setSending] = useState(false);
  const [deleting, setDeleting] = useState('');

  const loadAlerts = useCallback(async () => {
    setError('');
    try {
      const data = await api.get('/notifications/admin-alerts');
      setAlerts(data.alerts || []);
    } catch (err) {
      setError(err.message);
      setAlerts([]);
    }
  }, []);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  function update(key, value) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');

    const errors = {};
    if (!form.title.trim()) errors.title = 'Alert title is required';
    if (!form.body.trim()) errors.body = 'Alert message is required';
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    setSending(true);
    try {
      const data = await api.post('/notifications/admin-alerts', {
        ...form,
        title: form.title.trim(),
        body: form.body.trim(),
      });
      setSuccess(data.message);
      setForm(EMPTY_FORM);
      setFieldErrors({});
      await loadAlerts();
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.fieldErrors || {});
    } finally {
      setSending(false);
    }
  }

  async function removeAlert(alert) {
    if (!window.confirm(`Remove "${alert.title}" from all recipients?`)) return;

    setDeleting(alert.id);
    setError('');
    setSuccess('');
    try {
      await api.del(`/notifications/admin-alerts/${alert.id}`);
      setAlerts((previous) => (previous || []).filter((item) => item.id !== alert.id));
      setSuccess('Alert removed');
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting('');
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="pv-page-title">Alert management</h1>
      <p className="mt-1 text-sm text-navy-400">
        Send school announcements to active parents and teachers.
      </p>

      <form onSubmit={handleSubmit} noValidate className="pv-card mt-5 space-y-4">
        <h2 className="text-base font-bold text-navy-900">Create alert</h2>

        <AlertBanner message={error} />
        {success ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800">
            {success}
          </div>
        ) : null}

        <div>
          <label className="pv-label" htmlFor="alert-title">
            Title
          </label>
          <input
            id="alert-title"
            className={`pv-input ${fieldErrors.title ? 'pv-input-error' : ''}`}
            value={form.title}
            onChange={(event) => update('title', event.target.value)}
            placeholder="e.g. School closed tomorrow"
            maxLength={200}
          />
          {fieldErrors.title ? <p className="pv-field-error">{fieldErrors.title}</p> : null}
        </div>

        <div>
          <label className="pv-label" htmlFor="alert-message">
            Message
          </label>
          <textarea
            id="alert-message"
            rows={4}
            className={`pv-input resize-y ${fieldErrors.body ? 'pv-input-error' : ''}`}
            value={form.body}
            onChange={(event) => update('body', event.target.value)}
            placeholder="Write the alert message…"
            maxLength={1000}
          />
          <div className="mt-1 flex justify-between gap-3">
            {fieldErrors.body ? (
              <p className="pv-field-error">{fieldErrors.body}</p>
            ) : (
              <span />
            )}
            <span className="text-xs text-navy-400">{form.body.length}/1000</span>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="pv-label" htmlFor="alert-audience">
              Send to
            </label>
            <select
              id="alert-audience"
              className="pv-input"
              value={form.audience}
              onChange={(event) => update('audience', event.target.value)}
            >
              <option value="parents">All parents</option>
              <option value="teachers">All teachers</option>
              <option value="parents_and_teachers">Parents and teachers</option>
            </select>
          </div>

          <div>
            <label className="pv-label" htmlFor="alert-priority">
              Priority
            </label>
            <select
              id="alert-priority"
              className="pv-input"
              value={form.priority}
              onChange={(event) => update('priority', event.target.value)}
            >
              <option value="low">Low</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
        </div>

        <button type="submit" className="pv-btn-primary w-full sm:w-auto" disabled={sending}>
          {sending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="h-4 w-4" aria-hidden="true" />
          )}
          Send alert
        </button>
      </form>

      <section className="mt-7">
        <h2 className="text-lg font-bold text-navy-900">Sent alerts</h2>
        <p className="mt-1 text-sm text-navy-400">
          Removing an alert also removes it from every recipient.
        </p>

        <div className="mt-4">
          {alerts === null ? (
            <LoadingState label="Loading sent alerts…" />
          ) : alerts.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="No alerts sent yet"
              description="Alerts you create will appear here."
            />
          ) : (
            <ul className="space-y-3">
              {alerts.map((alert) => (
                <li key={alert.id} className="pv-card">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-navy-900">{alert.title}</h3>
                        <span className="rounded-full bg-navy-50 px-2 py-0.5 text-[10px] font-bold uppercase text-navy-700">
                          {alert.priority}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-navy-600">{alert.body}</p>
                      <p className="mt-2 text-xs text-navy-400">
                        {AUDIENCE_LABELS[alert.audience]} · {alert.recipientCount} recipients ·{' '}
                        {alert.readCount} read · {formatDateTime(alert.createdAt)}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="shrink-0 rounded-lg p-2 text-crimson hover:bg-crimson/5 disabled:opacity-50"
                      onClick={() => removeAlert(alert)}
                      disabled={deleting === alert.id}
                      aria-label={`Remove ${alert.title}`}
                    >
                      {deleting === alert.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
