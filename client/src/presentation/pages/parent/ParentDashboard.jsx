import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquarePlus, Users } from 'lucide-react';
import { api } from '../../../infrastructure/api.js';
import { useAuth } from '../../../application/context/AuthContext.jsx';
import LoadingState from '../../components/LoadingState.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import AlertBanner from '../../components/AlertBanner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';

export default function ParentDashboard() {
  const { user } = useAuth();
  const [students, setStudents] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [studentData, feedbackData] = await Promise.all([
          api.get('/students/mine'),
          api.get('/feedback/mine'),
        ]);
        if (!active) return;
        setStudents(studentData.students);
        setFeedback(feedbackData.feedback);
      } catch (err) {
        if (active) setError(err.message);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  const loading = students === null || feedback === null;

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="pv-page-title">Namaste, {user?.name}</h1>
          <p className="mt-1 text-sm text-navy-400">
            Submit feedback to the school and follow the response.
          </p>
        </div>
        <Link to="/feedback" className="pv-btn-primary w-full sm:w-auto">
          <MessageSquarePlus className="h-4 w-4" aria-hidden="true" /> Give feedback
        </Link>
      </div>

      <AlertBanner message={error} />

      {loading && !error ? (
        <LoadingState label="Loading your dashboard…" />
      ) : (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <section className="pv-card">
            <h2 className="text-sm font-semibold text-navy-900">Linked students</h2>
            <div className="mt-3">
              {students?.length ? (
                <ul className="divide-y divide-cream-200">
                  {students.map((student) => (
                    <li key={student.id} className="py-3 first:pt-0 last:pb-0">
                      <p className="text-sm font-semibold text-navy-900">{student.fullName}</p>
                      <p className="text-xs text-navy-400">
                        Grade {student.grade} — Section {student.section} • Roll{' '}
                        {student.rollNumber}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  icon={Users}
                  title="No students linked to this account"
                  description="The school office links your child's record after verifying your registration."
                />
              )}
            </div>
          </section>

          <section className="pv-card">
            <h2 className="text-sm font-semibold text-navy-900">Recent feedback</h2>
            <div className="mt-3">
              {feedback?.length ? (
                <ul className="divide-y divide-cream-200">
                  {feedback.slice(0, 5).map((item) => (
                    <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                      <Link to={`/my-feedback/${item.id}`} className="block hover:opacity-90">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-navy-900">{item.category}</p>
                          <StatusBadge status={item.status} />
                        </div>
                        {item.aboutStudent ? (
                          <p className="mt-0.5 text-xs text-navy-400">
                            About {item.aboutStudent.fullName}
                          </p>
                        ) : null}
                        <p className="mt-1 line-clamp-2 text-xs text-navy-500">
                          {item.description}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  title="No feedback submitted yet"
                  description="Your submissions and the school's replies will appear here."
                  action={
                    <Link to="/feedback" className="pv-btn-primary">
                      Give feedback
                    </Link>
                  }
                />
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
