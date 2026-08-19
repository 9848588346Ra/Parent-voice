import { useEffect, useState } from 'react';
import { Loader2, Plus, Search, Trash2, X } from 'lucide-react';
import { api } from '../../../infrastructure/api.js';
import { formatDateTime } from '../../../domain/feedback.js';
import AlertBanner from '../../components/AlertBanner.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import LoadingState from '../../components/LoadingState.jsx';

const EMPTY_FORM = {
  name: '',
  email: '',
  password: '',
  phone: '',
  teachingModule: '',
  status: 'active',
};

const STATUS_STYLES = {
  pending: 'text-amber-700',
  active: 'text-emerald-700',
  suspended: 'text-crimson',
};

export default function AdminTeachersPage() {
  const [teachers, setTeachers] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [rowBusy, setRowBusy] = useState('');

  useEffect(() => {
    let active = true;
    setTeachers(null);
    setError('');

    const params = new URLSearchParams({ page: String(page), limit: '12' });
    if (q.trim()) params.set('q', q.trim());
    if (status) params.set('status', status);

    api
      .get(`/staff/teachers?${params.toString()}`)
      .then((data) => {
        if (!active) return;
        setTeachers(data.teachers);
        setPagination(data.pagination);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });

    return () => {
      active = false;
    };
  }, [q, status, page, reloadKey]);

  function updateForm(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleCreate(event) {
    event.preventDefault();
    setFormError('');
    const errors = {};
    if (!form.name.trim()) errors.name = 'Full name is required';
    if (!form.email.trim()) errors.email = 'Email is required';
    if (!form.password) errors.password = 'Temporary password is required';
    else if (form.password.length < 8) errors.password = 'Use at least 8 characters';
    else if (!/\d/.test(form.password)) errors.password = 'Include a number';
    else if (!/[^A-Za-z0-9]/.test(form.password)) errors.password = 'Include a symbol';
    if (!form.teachingModule.trim()) errors.teachingModule = 'Enter which module they teach';
    setFormErrors(errors);
    if (Object.keys(errors).length) return;

    setSaving(true);
    try {
      await api.post('/staff/teachers', {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        teachingModule: form.teachingModule.trim(),
        status: form.status,
      });
      setForm(EMPTY_FORM);
      setAddOpen(false);
      setPage(1);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setFormError(err.message);
      setFormErrors(err.fieldErrors || {});
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(teacher, nextStatus) {
    setRowBusy(teacher.id);
    setError('');
    try {
      await api.patch(`/staff/teachers/${teacher.id}`, { status: nextStatus });
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setRowBusy('');
    }
  }

  async function handleDelete(teacher) {
    const ok = window.confirm(`Remove teacher ${teacher.name}?`);
    if (!ok) return;

    setRowBusy(teacher.id);
    setError('');
    try {
      await api.del(`/staff/teachers/${teacher.id}`);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setRowBusy('');
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="pv-page-title">Teacher management</h1>
          <p className="mt-1 text-sm text-navy-400">
            View teachers, add new staff, and see which module each teacher covers.
          </p>
        </div>
        <button
          type="button"
          className="pv-btn-primary w-full sm:w-auto"
          onClick={() => setAddOpen(true)}
        >
          <Plus className="h-4 w-4" aria-hidden="true" /> Add teacher
        </button>
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <label className="relative block min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-300"
            aria-hidden="true"
          />
          <input
            className="pv-input pl-9"
            placeholder="Search by name, email, or module…"
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
          />
        </label>
        <select
          className="pv-input w-full sm:w-44"
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {error ? (
        <div className="mt-4">
          <AlertBanner message={error} />
        </div>
      ) : null}

      {teachers === null ? (
        <div className="mt-6">
          <LoadingState label="Loading teachers…" />
        </div>
      ) : teachers.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No teachers yet"
            description="Add a teacher or wait for teacher signup requests to appear here."
          />
        </div>
      ) : (
        <div className="pv-table-wrap mt-5">
          <div className="overflow-x-auto rounded-xl border border-cream-200 bg-white shadow-card">
            <table className="min-w-[48rem] text-left text-sm">
              <thead className="border-b border-cream-200 bg-cream/60 text-xs uppercase tracking-wide text-navy-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Teacher</th>
                  <th className="px-4 py-3 font-semibold">Module</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Joined</th>
                  <th className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {teachers.map((teacher) => (
                  <tr key={teacher.id} className="text-navy-800">
                    <td className="px-4 py-3">
                      <p className="font-medium text-navy-900">{teacher.name}</p>
                      <p className="text-xs text-navy-400">{teacher.email}</p>
                      {teacher.phone ? (
                        <p className="text-xs text-navy-400">{teacher.phone}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">{teacher.teachingModule || '—'}</td>
                    <td className="px-4 py-3">
                      <select
                        className={`rounded-lg border border-cream-200 bg-white px-2 py-1.5 text-sm capitalize ${
                          STATUS_STYLES[teacher.status] || ''
                        }`}
                        value={teacher.status}
                        disabled={rowBusy === teacher.id}
                        onChange={(e) => updateStatus(teacher, e.target.value)}
                      >
                        <option value="pending">pending</option>
                        <option value="active">active</option>
                        <option value="suspended">suspended</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-navy-500">
                      {formatDateTime(teacher.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium text-crimson hover:bg-crimson/5 disabled:opacity-50"
                        disabled={rowBusy === teacher.id}
                        onClick={() => handleDelete(teacher)}
                      >
                        {rowBusy === teacher.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        )}
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {pagination && pagination.pages > 1 ? (
        <div className="mt-4 flex items-center justify-between gap-3 text-sm text-navy-500">
          <p>
            Page {pagination.page} of {pagination.pages} · {pagination.total} teachers
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              className="pv-btn-secondary"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <button
              type="button"
              className="pv-btn-secondary"
              disabled={page >= pagination.pages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      ) : null}

      {addOpen ? (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-navy-900/40 p-3 sm:items-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-teacher-title"
            className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-panel sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="add-teacher-title" className="text-lg font-bold text-navy-900">
                  Add teacher
                </h2>
                <p className="mt-1 text-sm text-navy-400">
                  Create a teacher account and set their teaching module.
                </p>
              </div>
              <button
                type="button"
                className="rounded-lg p-2 text-navy-500 hover:bg-cream"
                onClick={() => setAddOpen(false)}
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4">
              <AlertBanner message={formError} />
            </div>

            <form onSubmit={handleCreate} noValidate className="mt-4 space-y-4">
              <div>
                <label className="pv-label" htmlFor="teacher-name">
                  Full name
                </label>
                <input
                  id="teacher-name"
                  className={`pv-input ${formErrors.name ? 'pv-input-error' : ''}`}
                  value={form.name}
                  onChange={(e) => updateForm('name', e.target.value)}
                />
                {formErrors.name ? <p className="pv-field-error">{formErrors.name}</p> : null}
              </div>

              <div>
                <label className="pv-label" htmlFor="teacher-email">
                  Email
                </label>
                <input
                  id="teacher-email"
                  type="email"
                  className={`pv-input ${formErrors.email ? 'pv-input-error' : ''}`}
                  value={form.email}
                  onChange={(e) => updateForm('email', e.target.value)}
                />
                {formErrors.email ? <p className="pv-field-error">{formErrors.email}</p> : null}
              </div>

              <div>
                <label className="pv-label" htmlFor="teacher-module">
                  Teaching module
                </label>
                <input
                  id="teacher-module"
                  className={`pv-input ${formErrors.teachingModule ? 'pv-input-error' : ''}`}
                  placeholder="e.g. Mathematics"
                  value={form.teachingModule}
                  onChange={(e) => updateForm('teachingModule', e.target.value)}
                />
                {formErrors.teachingModule ? (
                  <p className="pv-field-error">{formErrors.teachingModule}</p>
                ) : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="pv-label" htmlFor="teacher-password">
                    Temporary password
                  </label>
                  <input
                    id="teacher-password"
                    type="password"
                    className={`pv-input ${formErrors.password ? 'pv-input-error' : ''}`}
                    value={form.password}
                    onChange={(e) => updateForm('password', e.target.value)}
                  />
                  {formErrors.password ? (
                    <p className="pv-field-error">{formErrors.password}</p>
                  ) : (
                    <p className="mt-1.5 text-xs text-navy-400">
                      At least 8 characters, with a number and symbol.
                    </p>
                  )}
                </div>
                <div>
                  <label className="pv-label" htmlFor="teacher-status">
                    Status
                  </label>
                  <select
                    id="teacher-status"
                    className="pv-input"
                    value={form.status}
                    onChange={(e) => updateForm('status', e.target.value)}
                  >
                    <option value="active">Active</option>
                    <option value="pending">Pending</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="pv-label" htmlFor="teacher-phone">
                  Mobile number
                </label>
                <input
                  id="teacher-phone"
                  type="tel"
                  className={`pv-input ${formErrors.phone ? 'pv-input-error' : ''}`}
                  placeholder="+977 98-XXXX XXXX"
                  value={form.phone}
                  onChange={(e) => updateForm('phone', e.target.value)}
                />
                {formErrors.phone ? <p className="pv-field-error">{formErrors.phone}</p> : null}
              </div>

              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  className="pv-btn-secondary w-full sm:w-auto"
                  onClick={() => setAddOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="pv-btn-primary w-full sm:w-auto" disabled={saving}>
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    'Save teacher'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
