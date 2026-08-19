import { useEffect, useState } from 'react';
import { Loader2, Plus, Search, X } from 'lucide-react';
import { api } from '../../../infrastructure/api.js';
import { formatDateTime } from '../../../domain/feedback.js';
import AlertBanner from '../../components/AlertBanner.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import LoadingState from '../../components/LoadingState.jsx';

const ROLES = ['parent', 'teacher', 'admin'];
const STATUSES = ['pending', 'active', 'suspended'];

const ROLE_STYLES = {
  parent: 'bg-orange-50 text-orange-800',
  teacher: 'bg-pink-50 text-pink-800',
  admin: 'bg-navy-50 text-navy-800',
};

const STATUS_STYLES = {
  pending: 'text-amber-700',
  active: 'text-emerald-700',
  suspended: 'text-crimson',
};

const EMPTY_INVITE = {
  name: '',
  email: '',
  password: '',
  role: '',
  phone: '',
  status: '',
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [invite, setInvite] = useState(EMPTY_INVITE);
  const [inviteErrors, setInviteErrors] = useState({});
  const [inviteError, setInviteError] = useState('');
  const [savingInvite, setSavingInvite] = useState(false);
  const [rowBusy, setRowBusy] = useState('');

  useEffect(() => {
    let active = true;
    setUsers(null);
    setError('');

    const params = new URLSearchParams({ page: String(page), limit: '10' });
    if (q.trim()) params.set('q', q.trim());
    if (role) params.set('role', role);
    if (status) params.set('status', status);

    api
      .get(`/staff/users?${params.toString()}`)
      .then((data) => {
        if (!active) return;
        setUsers(data.users);
        setPagination(data.pagination);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });

    return () => {
      active = false;
    };
  }, [q, role, status, page, reloadKey]);

  async function handleInvite(event) {
    event.preventDefault();
    setInviteError('');
    const errors = {};
    if (!invite.name.trim()) errors.name = 'Full name is required';
    if (!invite.email.trim()) errors.email = 'Email is required';
    if (!invite.password) errors.password = 'Temporary password is required';
    else if (invite.password.length < 8) errors.password = 'Use at least 8 characters';
    else if (!/\d/.test(invite.password)) errors.password = 'Include a number';
    else if (!/[^A-Za-z0-9]/.test(invite.password)) errors.password = 'Include a symbol';
    if (!invite.role) errors.role = 'Select a role';
    setInviteErrors(errors);
    if (Object.keys(errors).length) return;

    setSavingInvite(true);
    try {
      const payload = {
        name: invite.name.trim(),
        email: invite.email.trim(),
        password: invite.password,
        role: invite.role,
        phone: invite.phone.trim(),
      };
      if (invite.status) payload.status = invite.status;
      await api.post('/staff/users', payload);
      setInvite(EMPTY_INVITE);
      setInviteOpen(false);
      setPage(1);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setInviteError(err.message);
      setInviteErrors(err.fieldErrors || {});
    } finally {
      setSavingInvite(false);
    }
  }

  async function patchUser(id, body) {
    setRowBusy(id);
    setError('');
    try {
      await api.patch(`/staff/users/${id}`, body);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setRowBusy('');
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="pv-page-title">User management</h1>
          <p className="mt-1 text-sm text-navy-400">
            Manage access, roles and status for portal users across the institution.
          </p>
        </div>
        <button type="button" className="pv-btn-primary w-full sm:w-auto" onClick={() => setInviteOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" /> Invite new user
        </button>
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <label className="relative w-full flex-1 sm:min-w-[14rem]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
          <input
            className="pv-input pl-9"
            placeholder="Filter by name or email…"
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
          />
        </label>
        <select
          className="pv-input w-full sm:w-auto sm:min-w-[10rem]"
          value={role}
          onChange={(e) => {
            setPage(1);
            setRole(e.target.value);
          }}
        >
          <option value="">All roles</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <select
          className="pv-input w-full sm:w-auto sm:min-w-[10rem]"
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <AlertBanner message={error} />

      <div className="mt-5">
        {users === null && !error ? (
          <LoadingState label="Loading users…" />
        ) : users?.length ? (
          <>
            <div className="pv-table-wrap">
              <div className="overflow-x-auto rounded-xl border border-cream-200 bg-white shadow-card">
              <table className="min-w-[44rem] text-left text-sm">
                <thead className="border-b border-cream-200 bg-cream/60 text-xs uppercase tracking-wide text-navy-400">
                  <tr>
                    <th className="px-4 py-3 font-semibold">User</th>
                    <th className="px-4 py-3 font-semibold">Role</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Last active</th>
                    <th className="px-4 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id} className="border-b border-cream-200 last:border-0">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-navy-900">{user.name}</p>
                        <p className="text-xs text-navy-400">{user.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          className={`rounded-full px-2 py-1 text-xs font-semibold capitalize ${ROLE_STYLES[user.role]}`}
                          value={user.role}
                          disabled={rowBusy === user.id}
                          onChange={(e) => patchUser(user.id, { role: e.target.value })}
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          className={`rounded-lg border border-cream-200 bg-white px-2 py-1 text-xs font-semibold capitalize ${STATUS_STYLES[user.status]}`}
                          value={user.status}
                          disabled={rowBusy === user.id}
                          onChange={(e) => patchUser(user.id, { status: e.target.value })}
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-xs text-navy-500">
                        {user.lastActive ? formatDateTime(user.lastActive) : 'Never'}
                      </td>
                      <td className="px-4 py-3">
                        {user.status === 'pending' ? (
                          <button
                            type="button"
                            className="text-xs font-semibold text-navy-700 hover:underline"
                            disabled={rowBusy === user.id}
                            onClick={() => patchUser(user.id, { status: 'active' })}
                          >
                            Activate
                          </button>
                        ) : (
                          <span className="text-xs text-navy-300">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>

            {pagination ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-navy-400">
                <p>
                  Showing {(pagination.page - 1) * pagination.limit + 1}–
                  {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
                  {pagination.total} users
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="pv-btn-secondary !px-3 !py-1.5 !text-xs"
                    disabled={pagination.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="pv-btn-secondary !px-3 !py-1.5 !text-xs"
                    disabled={pagination.page >= pagination.pages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            ) : null}
          </>
        ) : !error ? (
          <EmptyState
            title="No users found"
            description="Try a different filter, or invite a new user to get started."
          />
        ) : null}
      </div>

      {inviteOpen ? (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-navy-900/40 p-4 sm:items-center">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-panel">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-navy-900">Invite new user</h2>
              <button
                type="button"
                className="rounded-lg p-1 text-navy-400 hover:bg-cream"
                onClick={() => setInviteOpen(false)}
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <AlertBanner message={inviteError} />

            <form onSubmit={handleInvite} className="space-y-3" noValidate>
              <div>
                <label className="pv-label" htmlFor="invite-name">
                  Full name
                </label>
                <input
                  id="invite-name"
                  className={`pv-input ${inviteErrors.name ? 'pv-input-error' : ''}`}
                  placeholder="Enter full name"
                  value={invite.name}
                  onChange={(e) => setInvite((p) => ({ ...p, name: e.target.value }))}
                />
                {inviteErrors.name ? <p className="pv-field-error">{inviteErrors.name}</p> : null}
              </div>
              <div>
                <label className="pv-label" htmlFor="invite-email">
                  Email address
                </label>
                <input
                  id="invite-email"
                  type="email"
                  className={`pv-input ${inviteErrors.email ? 'pv-input-error' : ''}`}
                  placeholder="Enter email"
                  value={invite.email}
                  onChange={(e) => setInvite((p) => ({ ...p, email: e.target.value }))}
                />
                {inviteErrors.email ? <p className="pv-field-error">{inviteErrors.email}</p> : null}
              </div>
              <div>
                <label className="pv-label" htmlFor="invite-password">
                  Temporary password
                </label>
                <input
                  id="invite-password"
                  type="password"
                  className={`pv-input ${inviteErrors.password ? 'pv-input-error' : ''}`}
                  placeholder="Create a temporary password"
                  value={invite.password}
                  onChange={(e) => setInvite((p) => ({ ...p, password: e.target.value }))}
                />
                {inviteErrors.password ? (
                  <p className="pv-field-error">{inviteErrors.password}</p>
                ) : (
                  <p className="mt-1.5 text-xs text-navy-400">
                    At least 8 characters with a number and a symbol.
                  </p>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="pv-label" htmlFor="invite-role">
                    Role
                  </label>
                  <select
                    id="invite-role"
                    className={`pv-input ${inviteErrors.role ? 'pv-input-error' : ''}`}
                    value={invite.role}
                    onChange={(e) => setInvite((p) => ({ ...p, role: e.target.value }))}
                  >
                    <option value="">Select an option</option>
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  {inviteErrors.role ? <p className="pv-field-error">{inviteErrors.role}</p> : null}
                </div>
                <div>
                  <label className="pv-label" htmlFor="invite-status">
                    Status
                  </label>
                  <select
                    id="invite-status"
                    className="pv-input"
                    value={invite.status}
                    onChange={(e) => setInvite((p) => ({ ...p, status: e.target.value }))}
                  >
                    <option value="">Select an option</option>
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="pv-label" htmlFor="invite-phone">
                  Phone <span className="font-normal text-navy-400">(optional)</span>
                </label>
                <input
                  id="invite-phone"
                  className="pv-input"
                  placeholder="+977 98-XXXX XXXX"
                  value={invite.phone}
                  onChange={(e) => setInvite((p) => ({ ...p, phone: e.target.value }))}
                />
              </div>
              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button type="button" className="pv-btn-secondary w-full sm:w-auto" onClick={() => setInviteOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="pv-btn-primary w-full sm:w-auto" disabled={savingInvite}>
                  {savingInvite ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    'Create user'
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
