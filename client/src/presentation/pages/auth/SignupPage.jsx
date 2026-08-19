import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Loader2 } from 'lucide-react';
import AuthLayout from '../../components/AuthLayout.jsx';
import AlertBanner from '../../components/AlertBanner.jsx';
import { api } from '../../../infrastructure/api.js';

const RELATIONSHIP_OPTIONS = [
  'Mother / Legal Guardian',
  'Father / Legal Guardian',
  'Grandparent',
  'Other guardian',
];

export default function SignupPage() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    role: 'parent',
    email: '',
    password: '',
    confirmPassword: '',
    name: '',
    phone: '',
    relationshipToStudent: '',
    childFullName: '',
    teachingModule: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [linkedChild, setLinkedChild] = useState('');

  const steps = useMemo(
    () =>
      form.role === 'teacher'
        ? ['Account details', 'Teacher profile']
        : ['Account details', 'Guardian & child'],
    [form.role]
  );

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function validateStep(index) {
    const errors = {};
    if (index === 0) {
      if (!form.role) errors.role = 'Select how you are registering';
      if (!form.email.trim()) errors.email = 'Email address is required';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
        errors.email = 'Enter a valid email address';

      if (!form.password) errors.password = 'Password is required';
      else if (form.password.length < 8) errors.password = 'Use at least 8 characters';
      else if (!/\d/.test(form.password)) errors.password = 'Include at least one number';
      else if (!/[^A-Za-z0-9]/.test(form.password)) errors.password = 'Include at least one symbol';

      if (form.confirmPassword !== form.password)
        errors.confirmPassword = 'Passwords do not match';
    }

    if (index === 1) {
      if (!form.name.trim()) errors.name = 'Full name is required';
      if (form.phone.trim() && !/^\+?[0-9\s-]{7,20}$/.test(form.phone.trim()))
        errors.phone = 'Enter a valid phone number';

      if (form.role === 'parent') {
        if (!form.relationshipToStudent) errors.relationshipToStudent = 'Select a relationship';
        if (!form.childFullName.trim()) errors.childFullName = 'Enter your child\'s full name';
      }

      if (form.role === 'teacher' && !form.teachingModule.trim()) {
        errors.teachingModule = 'Enter which module you teach';
      }
    }

    return errors;
  }

  function handleNext() {
    const errors = validateStep(0);
    setFieldErrors(errors);
    if (Object.keys(errors).length === 0) {
      setFormError('');
      setStep(1);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const errors = validateStep(1);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const payload = {
        role: form.role,
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
      };

      if (form.role === 'parent') {
        payload.relationshipToStudent = form.relationshipToStudent;
        payload.childFullName = form.childFullName.trim();
      }

      if (form.role === 'teacher') {
        payload.teachingModule = form.teachingModule.trim();
      }

      const data = await api.post('/auth/register', payload);
      setSuccessMessage(data.message);
      setLinkedChild(data.linkedStudent?.fullName || '');
    } catch (err) {
      setFormError(err.message);
      setFieldErrors(err.fieldErrors || {});
      if (err.fieldErrors?.email || err.status === 409) setStep(0);
    } finally {
      setSubmitting(false);
    }
  }

  if (successMessage) {
    return (
      <AuthLayout eyebrow="Registration received" title="Account created">
        <div className="rounded-lg border border-cream-200 bg-cream px-4 py-4 text-sm text-navy-800">
          {successMessage}
          {linkedChild ? (
            <p className="mt-2 font-medium text-navy-900">Linked child: {linkedChild}</p>
          ) : null}
        </div>
        <Link to="/" className="pv-btn-primary mt-6 w-full">
          Back to sign in
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      eyebrow={`Step ${step + 1} of ${steps.length}`}
      title="Create your account"
      subtitle="Register as a parent or teacher. Admin access is managed by the school office."
      footer={
        <p>
          Already have an account?{' '}
          <Link to="/" className="font-semibold text-navy-800 underline">
            Sign in
          </Link>
        </p>
      }
    >
      <div className="mb-6 grid gap-2" style={{ gridTemplateColumns: `repeat(${steps.length}, 1fr)` }}>
        {steps.map((label, index) => (
          <div key={label}>
            <div
              className={`h-1 rounded-full ${index <= step ? 'bg-navy-800' : 'bg-cream-200'}`}
              aria-hidden="true"
            />
            <p
              className={`mt-1.5 text-xs font-medium ${
                index <= step ? 'text-navy-800' : 'text-navy-300'
              }`}
            >
              {label}
            </p>
          </div>
        ))}
      </div>

      <AlertBanner message={formError} />

      <form onSubmit={handleSubmit} noValidate>
        {step === 0 ? (
          <>
            <div className="mb-4">
              <p className="pv-label">Register as</p>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {[
                  { value: 'parent', label: 'Parent' },
                  { value: 'teacher', label: 'Teacher' },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => update('role', option.value)}
                    className={`rounded-lg border px-3 py-3 text-sm font-semibold transition ${
                      form.role === option.value
                        ? 'border-navy-800 bg-navy-50 text-navy-900'
                        : 'border-cream-200 bg-white text-navy-500 hover:border-navy-200'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              {fieldErrors.role ? <p className="pv-field-error">{fieldErrors.role}</p> : null}
            </div>

            <div className="mb-4">
              <label className="pv-label" htmlFor="signup-email">
                Email address
              </label>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                className={`pv-input ${fieldErrors.email ? 'pv-input-error' : ''}`}
                placeholder="Enter your email"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
              />
              {fieldErrors.email ? <p className="pv-field-error">{fieldErrors.email}</p> : null}
            </div>

            <div className="mb-4">
              <label className="pv-label" htmlFor="signup-password">
                Password
              </label>
              <input
                id="signup-password"
                type="password"
                autoComplete="new-password"
                className={`pv-input ${fieldErrors.password ? 'pv-input-error' : ''}`}
                placeholder="Create a strong password"
                value={form.password}
                onChange={(e) => update('password', e.target.value)}
              />
              {fieldErrors.password ? (
                <p className="pv-field-error">{fieldErrors.password}</p>
              ) : (
                <p className="mt-1.5 text-xs text-navy-400">
                  Must be at least 8 characters with a number and a symbol.
                </p>
              )}
            </div>

            <div className="mb-6">
              <label className="pv-label" htmlFor="signup-confirm">
                Confirm password
              </label>
              <input
                id="signup-confirm"
                type="password"
                autoComplete="new-password"
                className={`pv-input ${fieldErrors.confirmPassword ? 'pv-input-error' : ''}`}
                placeholder="Confirm your password"
                value={form.confirmPassword}
                onChange={(e) => update('confirmPassword', e.target.value)}
              />
              {fieldErrors.confirmPassword ? (
                <p className="pv-field-error">{fieldErrors.confirmPassword}</p>
              ) : null}
            </div>

            <button type="button" onClick={handleNext} className="pv-btn-primary w-full">
              Next step <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        ) : (
          <>
            <div className="mb-4">
              <label className="pv-label" htmlFor="signup-name">
                Full name
              </label>
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                className={`pv-input ${fieldErrors.name ? 'pv-input-error' : ''}`}
                placeholder="Enter your full name"
                value={form.name}
                onChange={(e) => update('name', e.target.value)}
              />
              {fieldErrors.name ? <p className="pv-field-error">{fieldErrors.name}</p> : null}
            </div>

            <div className="mb-4">
              <label className="pv-label" htmlFor="signup-phone">
                Mobile number
              </label>
              <input
                id="signup-phone"
                type="tel"
                autoComplete="tel"
                className={`pv-input ${fieldErrors.phone ? 'pv-input-error' : ''}`}
                placeholder="+977 98-XXXX XXXX"
                value={form.phone}
                onChange={(e) => update('phone', e.target.value)}
              />
              {fieldErrors.phone ? <p className="pv-field-error">{fieldErrors.phone}</p> : null}
            </div>

            {form.role === 'parent' ? (
              <>
                <div className="mb-4">
                  <label className="pv-label" htmlFor="signup-relationship">
                    Relationship to student
                  </label>
                  <select
                    id="signup-relationship"
                    className={`pv-input ${
                      fieldErrors.relationshipToStudent ? 'pv-input-error' : ''
                    }`}
                    value={form.relationshipToStudent}
                    onChange={(e) => update('relationshipToStudent', e.target.value)}
                  >
                    <option value="">Select an option</option>
                    {RELATIONSHIP_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.relationshipToStudent ? (
                    <p className="pv-field-error">{fieldErrors.relationshipToStudent}</p>
                  ) : null}
                </div>

                <div className="mb-6">
                  <label className="pv-label" htmlFor="signup-child">
                    Child&apos;s full name
                  </label>
                  <input
                    id="signup-child"
                    type="text"
                    className={`pv-input ${fieldErrors.childFullName ? 'pv-input-error' : ''}`}
                    placeholder="e.g. Raj Karki"
                    value={form.childFullName}
                    onChange={(e) => update('childFullName', e.target.value)}
                  />
                  {fieldErrors.childFullName ? (
                    <p className="pv-field-error">{fieldErrors.childFullName}</p>
                  ) : (
                    <p className="mt-1.5 text-xs text-navy-400">
                      Must match a student name already registered by the school.
                    </p>
                  )}
                </div>

                <p className="mb-5 rounded-lg bg-navy-50 px-3.5 py-3 text-xs leading-relaxed text-navy-600">
                  We check your child&apos;s name against school records. If it matches, your account
                  is linked automatically. The school office still verifies your account before you
                  can sign in.
                </p>
              </>
            ) : (
              <>
                <div className="mb-6">
                  <label className="pv-label" htmlFor="signup-module">
                    Teaching module
                  </label>
                  <input
                    id="signup-module"
                    type="text"
                    className={`pv-input ${fieldErrors.teachingModule ? 'pv-input-error' : ''}`}
                    placeholder="e.g. Mathematics, Science, English"
                    value={form.teachingModule}
                    onChange={(e) => update('teachingModule', e.target.value)}
                  />
                  {fieldErrors.teachingModule ? (
                    <p className="pv-field-error">{fieldErrors.teachingModule}</p>
                  ) : (
                    <p className="mt-1.5 text-xs text-navy-400">
                      Write which subject/module you teach at the school.
                    </p>
                  )}
                </div>

                <p className="mb-5 rounded-lg bg-navy-50 px-3.5 py-3 text-xs leading-relaxed text-navy-600">
                  Teacher accounts need verification by the school office before you can access the
                  staff inbox and class roster.
                </p>
              </>
            )}

            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setStep(0)} className="pv-btn-secondary">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
              </button>
              <button type="submit" className="pv-btn-primary flex-1" disabled={submitting}>
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <>
                    Finish <Check className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </form>
    </AuthLayout>
  );
}
