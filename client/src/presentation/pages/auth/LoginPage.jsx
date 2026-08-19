import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import AuthLayout from '../../components/AuthLayout.jsx';
import AlertBanner from '../../components/AlertBanner.jsx';
import { useAuth } from '../../../application/context/AuthContext.jsx';
import { homePathForRole } from '../../../domain/roles.js';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function validate() {
    const errors = {};
    if (!email.trim()) errors.email = 'Email or username is required';
    if (!password) errors.password = 'Password is required';
    return errors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      navigate(homePathForRole(user.role), { replace: true });
    } catch (err) {
      setFormError(err.message);
      setFieldErrors(err.fieldErrors || {});
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="Portal access"
      title="Sign in to portal"
      subtitle="Enter your credentials to access your account."
      footer={
        <p>
          Don&apos;t have an account?{' '}
          <Link to="/signup" className="font-semibold text-navy-800 underline">
            Register as a parent or teacher
          </Link>
        </p>
      }
    >
      <AlertBanner message={formError} />

      <form onSubmit={handleSubmit} noValidate>
        <div className="mb-4">
          <label className="pv-label" htmlFor="email">
            Email or username
          </label>
          <input
            id="email"
            type="text"
            autoComplete="username"
            className={`pv-input ${fieldErrors.email ? 'pv-input-error' : ''}`}
            placeholder="Enter your email or username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {fieldErrors.email ? <p className="pv-field-error">{fieldErrors.email}</p> : null}
        </div>

        <div className="mb-6">
          <label className="pv-label" htmlFor="password">
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              className={`pv-input pr-11 ${fieldErrors.password ? 'pv-input-error' : ''}`}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-navy-400 hover:text-navy-800"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {fieldErrors.password ? <p className="pv-field-error">{fieldErrors.password}</p> : null}
        </div>

        <button type="submit" className="pv-btn-primary w-full" disabled={submitting}>
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <>
              Sign in <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>
    </AuthLayout>
  );
}
