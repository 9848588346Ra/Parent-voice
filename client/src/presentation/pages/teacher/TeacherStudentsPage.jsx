import { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import { api } from '../../../infrastructure/api.js';
import AlertBanner from '../../components/AlertBanner.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import LoadingState from '../../components/LoadingState.jsx';

export default function TeacherStudentsPage() {
  const [students, setStudents] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/students/class')
      .then((data) => {
        if (active) setStudents(data.students);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="pv-page-title">My students</h1>
      <p className="mt-1 text-sm text-navy-400">
        Class roster for students where you are the assigned class teacher.
      </p>

      <AlertBanner message={error} />

      <div className="mt-6">
        {students === null && !error ? (
          <LoadingState label="Loading class roster…" />
        ) : students?.length ? (
          <div className="pv-table-wrap">
            <div className="overflow-x-auto rounded-xl border border-cream-200 bg-white shadow-card">
            <table className="min-w-[40rem] text-left text-sm">
              <thead className="border-b border-cream-200 bg-cream/60 text-xs uppercase tracking-wide text-navy-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">Grade</th>
                  <th className="px-4 py-3 font-semibold">Roll</th>
                  <th className="px-4 py-3 font-semibold">Linked parents</th>
                  <th className="px-4 py-3 font-semibold">Attendance</th>
                  <th className="px-4 py-3 font-semibold">GPA</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student.id} className="border-b border-cream-200 last:border-0">
                    <td className="px-4 py-3 font-medium text-navy-900">{student.fullName}</td>
                    <td className="px-4 py-3 text-navy-600">
                      {student.grade} — {student.section}
                    </td>
                    <td className="px-4 py-3 text-navy-600">{student.rollNumber}</td>
                    <td className="px-4 py-3 text-navy-600">
                      {student.linkedParents?.length
                        ? student.linkedParents.map((p) => p.name).join(', ')
                        : '—'}
                    </td>
                    <td className="px-4 py-3 text-navy-600">
                      {student.attendancePercent == null ? '—' : `${student.attendancePercent}%`}
                    </td>
                    <td className="px-4 py-3 text-navy-600">
                      {student.currentGpa == null ? '—' : student.currentGpa}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        ) : !error ? (
          <EmptyState
            icon={Users}
            title="No students assigned to you"
            description="When the office sets you as a class teacher, your roster will appear here."
          />
        ) : null}
      </div>
    </div>
  );
}
