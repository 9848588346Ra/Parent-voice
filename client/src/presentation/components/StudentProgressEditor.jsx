import { useState } from 'react';
import { Loader2, Plus, Trash2, X } from 'lucide-react';
import { api } from '../../infrastructure/api.js';
import AlertBanner from './AlertBanner.jsx';

function toInputValue(value) {
  return value === null || value === undefined ? '' : String(value);
}

function toDateInput(value) {
  if (!value) return '';
  return new Date(value).toISOString().slice(0, 10);
}

export default function StudentProgressEditor({ student, onClose, onSaved }) {
  const [currentGpa, setCurrentGpa] = useState(toInputValue(student.currentGpa));
  const [previousGpa, setPreviousGpa] = useState(toInputValue(student.previousGpa));
  const [attendancePercent, setAttendancePercent] = useState(
    toInputValue(student.attendancePercent)
  );
  const [currentTerm, setCurrentTerm] = useState(student.currentTerm || '');
  const [gpaTrend, setGpaTrend] = useState(
    (student.gpaTrend || []).map((point) => ({ term: point.term, gpa: toInputValue(point.gpa) }))
  );
  const [subjectResults, setSubjectResults] = useState(
    (student.subjectResults || []).map((item) => ({
      subject: item.subject,
      teacherName: item.teacherName || '',
      grade: item.grade || '',
      percentage: toInputValue(item.percentage),
    }))
  );
  const [missingWork, setMissingWork] = useState(
    (student.missingWork || []).map((item) => ({
      subject: item.subject,
      title: item.title,
      dueDate: toDateInput(item.dueDate),
    }))
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function updateRow(setter, index, key, value) {
    setter((rows) => rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)));
  }

  function removeRow(setter, index) {
    setter((rows) => rows.filter((_, i) => i !== index));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);

    try {
      const payload = {
        currentGpa: currentGpa === '' ? null : Number(currentGpa),
        previousGpa: previousGpa === '' ? null : Number(previousGpa),
        attendancePercent: attendancePercent === '' ? null : Number(attendancePercent),
        currentTerm: currentTerm.trim(),
        gpaTrend: gpaTrend
          .filter((point) => point.term.trim() && point.gpa !== '')
          .map((point) => ({ term: point.term.trim(), gpa: Number(point.gpa) })),
        subjectResults: subjectResults
          .filter((item) => item.subject.trim())
          .map((item) => ({
            subject: item.subject.trim(),
            teacherName: item.teacherName.trim(),
            grade: item.grade.trim(),
            percentage: item.percentage === '' ? null : Number(item.percentage),
          })),
        missingWork: missingWork
          .filter((item) => item.subject.trim() && item.title.trim())
          .map((item) => ({
            subject: item.subject.trim(),
            title: item.title.trim(),
            dueDate: item.dueDate || null,
          })),
      };

      await api.patch(`/staff/students/${student.id}/progress`, payload);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-navy-900/40 p-3 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="progress-editor-title"
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-panel sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="progress-editor-title" className="text-lg font-bold text-navy-900">
              Progress — {student.fullName}
            </h2>
            <p className="mt-1 text-sm text-navy-400">
              Parents see this on their Student progress page.
            </p>
          </div>
          <button
            type="button"
            className="rounded-lg p-2 text-navy-500 hover:bg-cream"
            onClick={onClose}
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4">
          <AlertBanner message={error} />
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="pv-label" htmlFor="progress-current-gpa">
                Current GPA
              </label>
              <input
                id="progress-current-gpa"
                type="number"
                step="0.01"
                min="0"
                max="4"
                className="pv-input"
                value={currentGpa}
                onChange={(e) => setCurrentGpa(e.target.value)}
              />
            </div>
            <div>
              <label className="pv-label" htmlFor="progress-previous-gpa">
                Previous term GPA
              </label>
              <input
                id="progress-previous-gpa"
                type="number"
                step="0.01"
                min="0"
                max="4"
                className="pv-input"
                value={previousGpa}
                onChange={(e) => setPreviousGpa(e.target.value)}
              />
            </div>
            <div>
              <label className="pv-label" htmlFor="progress-attendance">
                Attendance %
              </label>
              <input
                id="progress-attendance"
                type="number"
                min="0"
                max="100"
                className="pv-input"
                value={attendancePercent}
                onChange={(e) => setAttendancePercent(e.target.value)}
              />
            </div>
            <div>
              <label className="pv-label" htmlFor="progress-term">
                Current term
              </label>
              <input
                id="progress-term"
                className="pv-input"
                placeholder="e.g. the second terminal"
                value={currentTerm}
                onChange={(e) => setCurrentTerm(e.target.value)}
              />
            </div>
          </div>

          <section>
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-navy-900">GPA trend</h3>
              <button
                type="button"
                className="inline-flex items-center gap-1 text-sm font-medium text-navy-700 hover:underline"
                onClick={() => setGpaTrend((rows) => [...rows, { term: '', gpa: '' }])}
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> Add term
              </button>
            </div>
            <div className="mt-2 space-y-2">
              {gpaTrend.length === 0 ? (
                <p className="text-xs text-navy-400">No terms added yet.</p>
              ) : (
                gpaTrend.map((point, index) => (
                  <div key={index} className="flex gap-2">
                    <input
                      className="pv-input flex-1"
                      placeholder="Term (e.g. Shrawan)"
                      value={point.term}
                      onChange={(e) => updateRow(setGpaTrend, index, 'term', e.target.value)}
                    />
                    <input
                      className="pv-input w-24"
                      type="number"
                      step="0.01"
                      min="0"
                      max="4"
                      placeholder="GPA"
                      value={point.gpa}
                      onChange={(e) => updateRow(setGpaTrend, index, 'gpa', e.target.value)}
                    />
                    <button
                      type="button"
                      className="rounded-lg p-2 text-crimson hover:bg-crimson/5"
                      onClick={() => removeRow(setGpaTrend, index)}
                      aria-label="Remove term"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-navy-900">Subject breakdown</h3>
              <button
                type="button"
                className="inline-flex items-center gap-1 text-sm font-medium text-navy-700 hover:underline"
                onClick={() =>
                  setSubjectResults((rows) => [
                    ...rows,
                    { subject: '', teacherName: '', grade: '', percentage: '' },
                  ])
                }
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> Add subject
              </button>
            </div>
            <div className="mt-2 space-y-2">
              {subjectResults.length === 0 ? (
                <p className="text-xs text-navy-400">No subjects added yet.</p>
              ) : (
                subjectResults.map((item, index) => (
                  <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_5rem_5rem_auto]">
                    <input
                      className="pv-input"
                      placeholder="Subject"
                      value={item.subject}
                      onChange={(e) =>
                        updateRow(setSubjectResults, index, 'subject', e.target.value)
                      }
                    />
                    <input
                      className="pv-input"
                      placeholder="Teacher"
                      value={item.teacherName}
                      onChange={(e) =>
                        updateRow(setSubjectResults, index, 'teacherName', e.target.value)
                      }
                    />
                    <input
                      className="pv-input"
                      placeholder="Grade"
                      value={item.grade}
                      onChange={(e) => updateRow(setSubjectResults, index, 'grade', e.target.value)}
                    />
                    <input
                      className="pv-input"
                      type="number"
                      min="0"
                      max="100"
                      placeholder="%"
                      value={item.percentage}
                      onChange={(e) =>
                        updateRow(setSubjectResults, index, 'percentage', e.target.value)
                      }
                    />
                    <button
                      type="button"
                      className="rounded-lg p-2 text-crimson hover:bg-crimson/5"
                      onClick={() => removeRow(setSubjectResults, index)}
                      aria-label="Remove subject"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-navy-900">Missing work</h3>
              <button
                type="button"
                className="inline-flex items-center gap-1 text-sm font-medium text-navy-700 hover:underline"
                onClick={() =>
                  setMissingWork((rows) => [...rows, { subject: '', title: '', dueDate: '' }])
                }
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> Add item
              </button>
            </div>
            <div className="mt-2 space-y-2">
              {missingWork.length === 0 ? (
                <p className="text-xs text-navy-400">Nothing outstanding.</p>
              ) : (
                missingWork.map((item, index) => (
                  <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1.4fr_9rem_auto]">
                    <input
                      className="pv-input"
                      placeholder="Subject"
                      value={item.subject}
                      onChange={(e) => updateRow(setMissingWork, index, 'subject', e.target.value)}
                    />
                    <input
                      className="pv-input"
                      placeholder="Assignment"
                      value={item.title}
                      onChange={(e) => updateRow(setMissingWork, index, 'title', e.target.value)}
                    />
                    <input
                      className="pv-input"
                      type="date"
                      value={item.dueDate}
                      onChange={(e) => updateRow(setMissingWork, index, 'dueDate', e.target.value)}
                    />
                    <button
                      type="button"
                      className="rounded-lg p-2 text-crimson hover:bg-crimson/5"
                      onClick={() => removeRow(setMissingWork, index)}
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>

          <div className="flex flex-col-reverse gap-2 border-t border-cream-200 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              className="pv-btn-secondary w-full sm:w-auto"
              onClick={onClose}
            >
              Cancel
            </button>
            <button type="submit" className="pv-btn-primary w-full sm:w-auto" disabled={saving}>
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                'Save progress'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
