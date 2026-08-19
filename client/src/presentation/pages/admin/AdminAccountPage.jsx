import { useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { api } from '../../../infrastructure/api.js';
import AlertBanner from '../../components/AlertBanner.jsx';
import { useAuth } from '../../../application/context/AuthContext.jsx';

export default function AdminAccountPage() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function validate() {
    const errors = {};
    if (!form.currentPassword) errors.currentPassword = 'Current password is required';
    if (!form.newPassword) errors.newPassword = 'New password is required';
    else if (form.newPassword.length < 4)
      errors.newPassword = 'Use at least 4 characters';
    if (form.confirmPassword !== form.newPassword)
      errors.confirmPassword = 'Passwords do not match';
    return errors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    setSuccess('');

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    setSubmitting(true);
    try {
      const data = await api.post('/auth/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
        confirmPassword: form.confirmPassword,
      });
      setSuccess(data.message || 'Password updated successfully');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setFieldErrors({});
    } catch (err) {
      setFormError(err.message);
      setFieldErrors(err.fieldErrors || {});
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="pv-page-title">Account</h1>
      <p className="mt-1 text-sm text-navy-400">
        Manage your admin login details.
      </p>

      <div className="pv-card mt-5 space-y-1 text-sm">
        <p>
          <span className="text-navy-400">Name:</span>{' '}
          <span className="font-medium text-navy-900">{user?.name}</span>
        </p>
        <p>
          <span className="text-navy-400">Login:</span>{' '}
          <span className="font-medium text-navy-900">{user?.email}</span>
        </p>
        <p>
          <span className="text-navy-400">Role:</span>{' '}
          <span className="font-medium capitalize text-navy-900">{user?.role}</span>
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="pv-card mt-4 space-y-4">
        <div>
          <h2 className="text-base font-bold text-navy-900">Change password</h2>
          <p className="mt-1 text-sm text-navy-400">
            Enter your current password, then choose a new one.
          </p>
        </div>

        <AlertBanner message={formError} />
        {success ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800">
            {success}
          </div>
        ) : null}

        <div>
          <label className="pv-label" htmlFor="current-password">
            Current password
          </label>
          <input
            id="current-password"
            type="password"
            autoComplete="current-password"
            className={`pv-input ${fieldErrors.currentPassword ? 'pv-input-error' : ''}`}
            value={form.currentPassword}
            onChange={(e) => update('currentPassword', e.target.value)}
          />
          {fieldErrors.currentPassword ? (
            <p className="pv-field-error">{fieldErrors.currentPassword}</p>
          ) : null}
        </div>

        <div>
          <label className="pv-label" htmlFor="new-password">
            New password
          </label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            className={`pv-input ${fieldErrors.newPassword ? 'pv-input-error' : ''}`}
            value={form.newPassword}
            onChange={(e) => update('newPassword', e.target.value)}
          />
          {fieldErrors.newPassword ? (
            <p className="pv-field-error">{fieldErrors.newPassword}</p>
          ) : (
            <p className="mt-1.5 text-xs text-navy-400">At least 4 characters.</p>
          )}
        </div>

        <div>
          <label className="pv-label" htmlFor="confirm-password">
            Confirm new password
          </label>
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            className={`pv-input ${fieldErrors.confirmPassword ? 'pv-input-error' : ''}`}
            value={form.confirmPassword}
            onChange={(e) => update('confirmPassword', e.target.value)}
          />
          {fieldErrors.confirmPassword ? (
            <p className="pv-field-error">{fieldErrors.confirmPassword}</p>
          ) : null}
        </div>

        <button type="submit" className="pv-btn-primary w-full sm:w-auto" disabled={submitting}>
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <>
              <Check className="h-4 w-4" aria-hidden="true" /> Update password
            </>
          )}
        </button>
      </form>
    </div>
  );
}
