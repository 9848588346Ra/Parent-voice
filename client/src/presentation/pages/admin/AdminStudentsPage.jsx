import { useEffect, useState } from 'react';
import { LineChart, Loader2, Plus, Search, Trash2, X } from 'lucide-react';
import { api } from '../../../infrastructure/api.js';
import AlertBanner from '../../components/AlertBanner.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import LoadingState from '../../components/LoadingState.jsx';
import StudentProgressEditor from '../../components/StudentProgressEditor.jsx';

const EMPTY_FORM = {
  fullName: '',
  grade: '',
  section: '',
  rollNumber: '',
  admissionNumber: '',
};

export default function AdminStudentsPage() {
  const [students, setStudents] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [rowBusy, setRowBusy] = useState('');
  const [progressStudent, setProgressStudent] = useState(null);

  useEffect(() => {
    let active = true;
    setStudents(null);
    setError('');

    const params = new URLSearchParams({ page: String(page), limit: '12' });
    if (q.trim()) params.set('q', q.trim());

    api
      .get(`/staff/students?${params.toString()}`)
      .then((data) => {
        if (!active) return;
        setStudents(data.students);
        setPagination(data.pagination);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });

    return () => {
      active = false;
    };
  }, [q, page, reloadKey]);

  function updateForm(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleCreate(event) {
    event.preventDefault();
    setFormError('');
    const errors = {};
    if (!form.fullName.trim()) errors.fullName = 'Student full name is required';
    if (!form.grade.trim()) errors.grade = 'Grade is required';
    if (!form.section.trim()) errors.section = 'Section is required';
    if (!form.rollNumber.trim()) errors.rollNumber = 'Roll number is required';
    if (!form.admissionNumber.trim()) errors.admissionNumber = 'Admission number is required';
    setFormErrors(errors);
    if (Object.keys(errors).length) return;

    setSaving(true);
    try {
      await api.post('/staff/students', {
        fullName: form.fullName.trim(),
        grade: form.grade.trim(),
        section: form.section.trim(),
        rollNumber: form.rollNumber.trim(),
        admissionNumber: form.admissionNumber.trim(),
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

  async function handleDelete(student) {
    const ok = window.confirm(
      `Remove ${student.fullName} from school records? Parents will no longer be able to link this name at signup.`
    );
    if (!ok) return;

    setRowBusy(student.id);
    setError('');
    try {
      await api.del(`/staff/students/${student.id}`);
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
          <h1 className="pv-page-title">Student management</h1>
          <p className="mt-1 text-sm text-navy-400">
            Add or remove student names used for parent signup linking.
          </p>
        </div>
        <button
          type="button"
          className="pv-btn-primary w-full sm:w-auto"
          onClick={() => setAddOpen(true)}
        >
          <Plus className="h-4 w-4" aria-hidden="true" /> Add student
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
            placeholder="Search by name, admission no., grade…"
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
          />
        </label>
      </div>

      {error ? (
        <div className="mt-4">
          <AlertBanner message={error} />
        </div>
      ) : null}

      {students === null ? (
        <div className="mt-6">
          <LoadingState label="Loading students…" />
        </div>
      ) : students.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No students yet"
            description="Add student names so parents can link their children during signup."
          />
        </div>
      ) : (
        <div className="pv-table-wrap mt-5">
          <div className="overflow-x-auto rounded-xl border border-cream-200 bg-white shadow-card">
            <table className="min-w-[52rem] text-left text-sm">
              <thead className="border-b border-cream-200 bg-cream/60 text-xs uppercase tracking-wide text-navy-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">Class</th>
                  <th className="px-4 py-3 font-semibold">Admission no.</th>
                  <th className="px-4 py-3 font-semibold">GPA</th>
                  <th className="px-4 py-3 font-semibold">Linked parents</th>
                  <th className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {students.map((student) => (
                  <tr key={student.id} className="text-navy-800">
                    <td className="px-4 py-3">
                      <p className="font-medium text-navy-900">{student.fullName}</p>
                      <p className="text-xs text-navy-400">Roll {student.rollNumber}</p>
                    </td>
                    <td className="px-4 py-3">
                      Grade {student.grade}
                      {student.section ? `-${student.section}` : ''}
                    </td>
                    <td className="px-4 py-3">{student.admissionNumber}</td>
                    <td className="px-4 py-3">
                      {typeof student.currentGpa === 'number'
                        ? student.currentGpa.toFixed(2)
                        : '—'}
                    </td>
                    <td className="px-4 py-3">
                      {student.linkedParents?.length
                        ? student.linkedParents.map((p) => p.name).join(', ')
                        : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium text-navy-700 hover:bg-cream"
                          onClick={() => setProgressStudent(student)}
                        >
                          <LineChart className="h-4 w-4" aria-hidden="true" />
                          Progress
                        </button>
                        <button
                          type="button"
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium text-crimson hover:bg-crimson/5 disabled:opacity-50"
                          disabled={rowBusy === student.id}
                          onClick={() => handleDelete(student)}
                        >
                          {rowBusy === student.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          )}
                          Remove
                        </button>
                      </div>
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
            Page {pagination.page} of {pagination.pages} · {pagination.total} students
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
            aria-labelledby="add-student-title"
            className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-panel sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="add-student-title" className="text-lg font-bold text-navy-900">
                  Add student
                </h2>
                <p className="mt-1 text-sm text-navy-400">
                  Parents can link this name during signup once it is saved.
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
                <label className="pv-label" htmlFor="student-name">
                  Full name
                </label>
                <input
                  id="student-name"
                  className={`pv-input ${formErrors.fullName ? 'pv-input-error' : ''}`}
                  value={form.fullName}
                  onChange={(e) => updateForm('fullName', e.target.value)}
                  placeholder="e.g. Raj Karki"
                />
                {formErrors.fullName ? (
                  <p className="pv-field-error">{formErrors.fullName}</p>
                ) : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="pv-label" htmlFor="student-grade">
                    Grade
                  </label>
                  <input
                    id="student-grade"
                    className={`pv-input ${formErrors.grade ? 'pv-input-error' : ''}`}
                    value={form.grade}
                    onChange={(e) => updateForm('grade', e.target.value)}
                    placeholder="8"
                  />
                  {formErrors.grade ? <p className="pv-field-error">{formErrors.grade}</p> : null}
                </div>
                <div>
                  <label className="pv-label" htmlFor="student-section">
                    Section
                  </label>
                  <input
                    id="student-section"
                    className={`pv-input ${formErrors.section ? 'pv-input-error' : ''}`}
                    value={form.section}
                    onChange={(e) => updateForm('section', e.target.value)}
                    placeholder="A"
                  />
                  {formErrors.section ? (
                    <p className="pv-field-error">{formErrors.section}</p>
                  ) : null}
                </div>
                <div>
                  <label className="pv-label" htmlFor="student-roll">
                    Roll no.
                  </label>
                  <input
                    id="student-roll"
                    className={`pv-input ${formErrors.rollNumber ? 'pv-input-error' : ''}`}
                    value={form.rollNumber}
                    onChange={(e) => updateForm('rollNumber', e.target.value)}
                    placeholder="14"
                  />
                  {formErrors.rollNumber ? (
                    <p className="pv-field-error">{formErrors.rollNumber}</p>
                  ) : null}
                </div>
              </div>

              <div>
                <label className="pv-label" htmlFor="student-admission">
                  Admission number
                </label>
                <input
                  id="student-admission"
                  className={`pv-input ${formErrors.admissionNumber ? 'pv-input-error' : ''}`}
                  value={form.admissionNumber}
                  onChange={(e) => updateForm('admissionNumber', e.target.value)}
                  placeholder="ADM-2082-0011"
                />
                {formErrors.admissionNumber ? (
                  <p className="pv-field-error">{formErrors.admissionNumber}</p>
                ) : null}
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
                    'Save student'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {progressStudent ? (
        <StudentProgressEditor
          student={progressStudent}
          onClose={() => setProgressStudent(null)}
          onSaved={() => {
            setProgressStudent(null);
            setReloadKey((k) => k + 1);
          }}
        />
      ) : null}
    </div>
  );
}
