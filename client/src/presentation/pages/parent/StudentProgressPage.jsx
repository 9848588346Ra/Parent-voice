import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CalendarDays, CircleCheck, TrendingUp, Users } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../../../infrastructure/api.js';
import AlertBanner from '../../components/AlertBanner.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import LoadingState from '../../components/LoadingState.jsx';

function formatGpa(value) {
  return typeof value === 'number' ? value.toFixed(2) : '—';
}

function formatDueDate(value) {
  if (!value) return null;
  return new Date(value).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
  });
}

function StatCard({ label, value, hint, icon: Icon, tone = 'default' }) {
  const critical = tone === 'critical';
  return (
    <div className={`pv-card ${critical ? 'bg-crimson text-white' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <p
          className={`text-xs font-semibold uppercase tracking-wide ${
            critical ? 'text-white/80' : 'text-navy-400'
          }`}
        >
          {label}
        </p>
        {Icon ? (
          <Icon
            className={`h-4 w-4 ${critical ? 'text-white/80' : 'text-navy-300'}`}
            aria-hidden="true"
          />
        ) : null}
      </div>
      <p className={`mt-2 text-3xl font-bold ${critical ? 'text-white' : 'text-navy-900'}`}>
        {value}
      </p>
      {hint ? (
        <p className={`mt-1 text-xs ${critical ? 'text-white/80' : 'text-navy-400'}`}>{hint}</p>
      ) : null}
    </div>
  );
}

export default function StudentProgressPage() {
  const [students, setStudents] = useState(null);
  const [selectedId, setSelectedId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/students/mine/progress')
      .then((data) => {
        if (!active) return;
        setStudents(data.students);
        if (data.students.length) setSelectedId(data.students[0].id);
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
          setStudents([]);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const selected = useMemo(
    () => (students || []).find((student) => student.id === selectedId) || null,
    [students, selectedId]
  );

  const gpaDelta = useMemo(() => {
    if (!selected) return null;
    if (typeof selected.currentGpa !== 'number' || typeof selected.previousGpa !== 'number') {
      return null;
    }
    return selected.currentGpa - selected.previousGpa;
  }, [selected]);

  if (students === null && !error) {
    return <LoadingState label="Loading student progress…" />;
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="pv-page-title">Student progress</h1>
          <p className="mt-1 text-sm text-navy-400">
            {selected?.currentTerm
              ? `Reviewing academic performance and attendance for ${selected.currentTerm}.`
              : 'Academic performance and attendance published by the school.'}
          </p>
        </div>

        {students && students.length > 1 ? (
          <div className="flex flex-wrap gap-1 rounded-full bg-white p-1 ring-1 ring-cream-200">
            {students.map((student) => (
              <button
                key={student.id}
                type="button"
                onClick={() => setSelectedId(student.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  student.id === selectedId
                    ? 'bg-crimson text-white'
                    : 'text-navy-600 hover:bg-cream'
                }`}
              >
                {student.fullName.split(' ')[0]}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <AlertBanner message={error} />

      {!students?.length ? (
        <div className="mt-6">
          <EmptyState
            icon={Users}
            title="No students linked to this account"
            description="The school office links your child's record after verifying your registration."
          />
        </div>
      ) : selected ? (
        <>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <StatCard
              label="Current GPA"
              value={formatGpa(selected.currentGpa)}
              icon={CircleCheck}
              hint={
                gpaDelta === null
                  ? 'No previous term on record'
                  : `${gpaDelta >= 0 ? '▲' : '▼'} ${Math.abs(gpaDelta).toFixed(2)} from last terminal`
              }
            />
            <StatCard
              label="Attendance"
              value={
                typeof selected.attendancePercent === 'number'
                  ? `${selected.attendancePercent}%`
                  : '—'
              }
              icon={CalendarDays}
              hint={`Grade ${selected.grade} — Section ${selected.section} • Roll ${selected.rollNumber}`}
            />
            <StatCard
              label="Missing work"
              value={selected.missingWork.length}
              icon={AlertTriangle}
              tone={selected.missingWork.length ? 'critical' : 'default'}
              hint={
                selected.missingWork.length
                  ? selected.missingWork
                      .slice(0, 2)
                      .map((item) => `${item.subject} — ${item.title}`)
                      .join(' • ')
                  : 'All assignments submitted'
              }
            />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <section className="pv-card">
              <h2 className="text-sm font-semibold text-navy-900">Academic growth trend</h2>
              <p className="mt-1 text-xs text-navy-400">
                Overall performance across core subjects this academic year.
              </p>
              <div className="mt-4 h-64">
                {selected.gpaTrend.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={selected.gpaTrend}
                      margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="gpaFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#C8102E" stopOpacity={0.28} />
                          <stop offset="100%" stopColor="#C8102E" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E8E2D9" />
                      <XAxis
                        dataKey="term"
                        tick={{ fontSize: 11, fill: '#4F6E96' }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        domain={[0, 4]}
                        tick={{ fontSize: 11, fill: '#4F6E96' }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip formatter={(value) => [Number(value).toFixed(2), 'GPA']} />
                      <Area
                        type="monotone"
                        dataKey="gpa"
                        stroke="#C8102E"
                        strokeWidth={2}
                        fill="url(#gpaFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyState
                    icon={TrendingUp}
                    title="No GPA history published"
                    description="Term results will appear here once the school records them."
                  />
                )}
              </div>
            </section>

            <section className="pv-card">
              <h2 className="text-sm font-semibold text-navy-900">Subject breakdown</h2>
              <div className="mt-4 space-y-4">
                {selected.subjectResults.length ? (
                  selected.subjectResults.map((item) => (
                    <div key={item.subject}>
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-sm font-semibold text-navy-900">{item.subject}</p>
                        <p className="text-xs font-medium text-navy-500">
                          {item.grade}
                          {typeof item.percentage === 'number' ? ` (${item.percentage}%)` : ''}
                        </p>
                      </div>
                      {item.teacherName ? (
                        <p className="text-xs text-navy-400">{item.teacherName}</p>
                      ) : null}
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-crimson/10">
                        <div
                          className="h-full rounded-full bg-crimson"
                          style={{ width: `${Math.min(100, Math.max(0, item.percentage || 0))}%` }}
                        />
                      </div>
                    </div>
                  ))
                ) : (
                  <EmptyState
                    title="No subject results yet"
                    description="Subject grades appear after the terminal results are published."
                  />
                )}
              </div>
            </section>
          </div>

          {selected.missingWork.length ? (
            <section className="pv-card mt-4">
              <h2 className="text-sm font-semibold text-navy-900">Missing work</h2>
              <ul className="mt-3 divide-y divide-cream-200">
                {selected.missingWork.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <p className="text-sm font-medium text-navy-900">{item.title}</p>
                      <p className="text-xs text-navy-400">{item.subject}</p>
                    </div>
                    {item.dueDate ? (
                      <span className="shrink-0 rounded-full bg-crimson/10 px-2.5 py-1 text-xs font-semibold text-crimson">
                        Due {formatDueDate(item.dueDate)}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
