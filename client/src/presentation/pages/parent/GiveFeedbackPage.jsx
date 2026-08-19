import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Send } from 'lucide-react';
import { api } from '../../../infrastructure/api.js';
import {
  ALL_FEEDBACK_CATEGORIES,
  CHILD_SPECIFIC_CATEGORIES,
  INSTITUTIONAL_CATEGORIES,
  isChildSpecificCategory,
} from '../../../domain/feedback.js';
import AlertBanner from '../../components/AlertBanner.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import LoadingState from '../../components/LoadingState.jsx';

const RATING_LABELS = {
  1: 'Poor',
  2: 'Fair',
  3: 'Neutral',
  4: 'Good',
  5: 'Excellent',
};

export default function GiveFeedbackPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState(null);
  const [subjectTeachers, setSubjectTeachers] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    category: '',
    aboutStudent: '',
    satisfactionRating: '',
    subject: '',
    targetTeacherId: '',
    description: '',
    isAnonymous: false,
  });

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/students/mine'), api.get('/students/subject-teachers')])
      .then(([studentData, teacherData]) => {
        if (active) {
          setStudents(studentData.students);
          setSubjectTeachers(teacherData.teachers || []);
        }
      })
      .catch((err) => {
        if (active) setLoadError(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  const needsStudent = isChildSpecificCategory(form.category);

  const canSubmitChildFeedback = useMemo(
    () => !needsStudent || (students && students.length > 0),
    [needsStudent, students]
  );

  function update(key, value) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'category' && !isChildSpecificCategory(value)) {
        next.aboutStudent = '';
        next.targetTeacherId = '';
      }
      return next;
    });
  }

  function validate() {
    const errors = {};
    if (!form.category) errors.category = 'Select a category';
    else if (!ALL_FEEDBACK_CATEGORIES.includes(form.category))
      errors.category = 'Select a valid category';

    if (isChildSpecificCategory(form.category)) {
      if (!form.aboutStudent) errors.aboutStudent = 'Select which child this feedback is about';
    }

    if (!form.satisfactionRating) errors.satisfactionRating = 'Choose a satisfaction rating';
    if (!form.description.trim()) errors.description = 'Please describe your experience';
    else if (form.description.trim().length > 1000)
      errors.description = 'Description must be at most 1000 characters';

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
      const payload = {
        category: form.category,
        satisfactionRating: Number(form.satisfactionRating),
        subject: form.subject.trim(),
        description: form.description.trim(),
        isAnonymous: form.isAnonymous,
      };
      if (isChildSpecificCategory(form.category)) {
        payload.aboutStudent = form.aboutStudent;
        if (form.targetTeacherId) payload.targetTeacherId = form.targetTeacherId;
      }

      const data = await api.post('/feedback', payload);
      navigate(`/my-feedback/${data.feedback.id}`, { replace: true });
    } catch (err) {
      setFormError(err.message);
      setFieldErrors(err.fieldErrors || {});
    } finally {
      setSubmitting(false);
    }
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-3xl">
        <AlertBanner message={loadError} />
      </div>
    );
  }

  if (students === null) {
    return <LoadingState label="Loading feedback form…" />;
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="pv-page-title">Share your experience</h1>
      <p className="mt-1 text-sm text-navy-400">
        Your insights help the school improve academics and support services.
      </p>

      <div className="mt-6 grid gap-4 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <aside className="order-2 space-y-3 lg:order-1">
          <div className="rounded-xl bg-navy-800 p-4 text-white">
            <p className="text-sm font-semibold">Building bridges</p>
            <p className="mt-2 text-xs leading-relaxed text-white/70">
              Consistent collaboration between guardians and educators supports every student&apos;s
              success.
            </p>
          </div>
          <div className="pv-card">
            <p className="text-sm font-semibold text-navy-900">Who can see this?</p>
            <p className="mt-1.5 text-xs leading-relaxed text-navy-500">
              School administrators review every submission. If it is about your child, the class
              teacher can also see it. Anonymous submissions hide your name from staff views.
            </p>
          </div>
        </aside>

        <form onSubmit={handleSubmit} noValidate className="pv-card order-1 space-y-5 lg:order-2">
          <AlertBanner message={formError} />

          <div>
            <p className="pv-label">What is your feedback regarding?</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {[...CHILD_SPECIFIC_CATEGORIES, ...INSTITUTIONAL_CATEGORIES].map((category) => {
                const selected = form.category === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => update('category', category)}
                    className={`rounded-lg border px-3 py-2.5 text-left text-sm transition ${
                      selected
                        ? 'border-navy-800 bg-navy-50 font-semibold text-navy-900'
                        : 'border-cream-200 bg-white text-navy-700 hover:border-navy-300'
                    }`}
                  >
                    {category}
                    <span className="mt-0.5 block text-[11px] font-normal text-navy-400">
                      {CHILD_SPECIFIC_CATEGORIES.includes(category)
                        ? 'About your child'
                        : 'About the school'}
                    </span>
                  </button>
                );
              })}
            </div>
            {fieldErrors.category ? <p className="pv-field-error">{fieldErrors.category}</p> : null}
          </div>

          {needsStudent ? (
            <>
              <div>
                <label className="pv-label" htmlFor="aboutStudent">
                  Which student is this about?
                </label>
                {students.length === 0 ? (
                  <EmptyState
                    title="No students linked to this account"
                    description="Child-specific feedback needs a linked student. Contact the school office, or choose an institutional category instead."
                  />
                ) : (
                  <select
                    id="aboutStudent"
                    className={`pv-input ${fieldErrors.aboutStudent ? 'pv-input-error' : ''}`}
                    value={form.aboutStudent}
                    onChange={(e) => update('aboutStudent', e.target.value)}
                  >
                    <option value="">Select an option</option>
                    {students.map((student) => (
                      <option key={student.id} value={student.id}>
                        {student.fullName} — Grade {student.grade} {student.section}, Roll{' '}
                        {student.rollNumber}
                      </option>
                    ))}
                  </select>
                )}
                {fieldErrors.aboutStudent ? (
                  <p className="pv-field-error">{fieldErrors.aboutStudent}</p>
                ) : null}
              </div>

              <div>
                <label className="pv-label" htmlFor="targetTeacher">
                  Subject teacher <span className="font-normal text-navy-400">(optional)</span>
                </label>
                <select
                  id="targetTeacher"
                  className={`pv-input ${fieldErrors.targetTeacherId ? 'pv-input-error' : ''}`}
                  value={form.targetTeacherId}
                  onChange={(e) => update('targetTeacherId', e.target.value)}
                >
                  <option value="">General / class teacher</option>
                  {subjectTeachers.map((teacher) => (
                    <option key={teacher.id} value={teacher.id}>
                      {teacher.subject} — {teacher.name}
                    </option>
                  ))}
                </select>
                {fieldErrors.targetTeacherId ? (
                  <p className="pv-field-error">{fieldErrors.targetTeacherId}</p>
                ) : (
                  <p className="mt-1.5 text-xs text-navy-400">
                    Selecting a subject sends this feedback directly to its teacher.
                  </p>
                )}
              </div>
            </>
          ) : null}

          <div>
            <p className="pv-label">Overall satisfaction</p>
            <div className="grid grid-cols-5 gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
              {[1, 2, 3, 4, 5].map((rating) => {
                const selected = Number(form.satisfactionRating) === rating;
                return (
                  <button
                    key={rating}
                    type="button"
                    onClick={() => update('satisfactionRating', String(rating))}
                    className={`min-h-[44px] rounded-lg border px-1 py-2 text-sm transition sm:min-w-[4.5rem] sm:px-3 ${
                      selected
                        ? 'border-navy-800 bg-navy-800 text-white'
                        : 'border-cream-200 bg-white text-navy-700 hover:border-navy-300'
                    }`}
                  >
                    <span className="block font-semibold">{rating}</span>
                    <span
                      className={`block text-[9px] sm:text-[10px] ${
                        selected ? 'text-white/80' : 'text-navy-400'
                      }`}
                    >
                      {RATING_LABELS[rating]}
                    </span>
                  </button>
                );
              })}
            </div>
            {fieldErrors.satisfactionRating ? (
              <p className="pv-field-error">{fieldErrors.satisfactionRating}</p>
            ) : null}
          </div>

          <div>
            <label className="pv-label" htmlFor="subject">
              Feedback title <span className="font-normal text-navy-400">(optional)</span>
            </label>
            <input
              id="subject"
              type="text"
              className="pv-input"
              placeholder="Short summary of your feedback"
              value={form.subject}
              onChange={(e) => update('subject', e.target.value)}
              maxLength={200}
            />
          </div>

          <div>
            <label className="pv-label" htmlFor="description">
              Detailed feedback
            </label>
            <textarea
              id="description"
              rows={5}
              className={`pv-input resize-y ${fieldErrors.description ? 'pv-input-error' : ''}`}
              placeholder="Please describe your experience in detail. Specific examples help the school respond."
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              maxLength={1000}
            />
            <div className="mt-1.5 flex items-center justify-between gap-2">
              {fieldErrors.description ? (
                <p className="pv-field-error !mt-0">{fieldErrors.description}</p>
              ) : (
                <span />
              )}
              <p className="text-xs text-navy-400">{form.description.length}/1000</p>
            </div>
          </div>

          <label className="flex items-start gap-3 rounded-lg border border-cream-200 bg-cream/50 px-3.5 py-3 text-sm text-navy-700">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-cream-200 text-navy-800 focus:ring-navy-600"
              checked={form.isAnonymous}
              onChange={(e) => update('isAnonymous', e.target.checked)}
            />
            <span>
              <span className="font-semibold text-navy-900">Submit anonymously</span>
              <span className="mt-0.5 block text-xs text-navy-500">
                Your name will be hidden from staff. The school can still link the record internally
                for auditing.
              </span>
            </span>
          </label>

          <div className="flex justify-stretch sm:justify-end">
            <button
              type="submit"
              className="pv-btn-primary w-full sm:w-auto"
              disabled={submitting || !canSubmitChildFeedback}
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <>
                  Submit feedback <Send className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
