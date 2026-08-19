import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Inbox } from 'lucide-react';
import { api } from '../../../infrastructure/api.js';
import { formatDateTime } from '../../../domain/feedback.js';
import AlertBanner from '../../components/AlertBanner.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import LoadingState from '../../components/LoadingState.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';

export default function AdminOverviewPage() {
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/staff/overview')
      .then((data) => {
        if (active) setOverview(data.overview);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <div className="mx-auto max-w-5xl">
        <AlertBanner message={error} />
      </div>
    );
  }

  if (!overview) return <LoadingState label="Loading administration overview…" />;

  const cards = [
    { label: 'Active portal users', value: overview.activeUsers },
    { label: 'Feedback total', value: overview.feedbackTotal },
    {
      label: 'Avg. satisfaction',
      value: overview.avgSatisfaction == null ? '—' : `${overview.avgSatisfaction} / 5`,
    },
    { label: 'Awaiting response', value: overview.awaitingResponse },
  ];

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="pv-page-title">Administration overview</h1>
          <p className="mt-1 text-sm text-navy-400">
            Feedback, users and engagement across the institution.
          </p>
        </div>
        <Link to="/admin/feedback" className="pv-btn-primary w-full sm:w-auto">
          <Inbox className="h-4 w-4" aria-hidden="true" /> Open feedback inbox
        </Link>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="pv-card">
            <p className="text-xs font-medium uppercase tracking-wide text-navy-400">
              {card.label}
            </p>
            <p className="mt-2 text-2xl font-bold text-navy-900">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <section className="pv-card">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-navy-900">Latest parent feedback</h2>
            <Link to="/admin/feedback" className="text-xs font-semibold text-navy-600">
              View all
            </Link>
          </div>
          <div className="mt-3">
            {overview.latest?.length ? (
              <ul className="divide-y divide-cream-200">
                {overview.latest.map((item) => (
                  <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                    <Link to={`/admin/feedback/${item.id}`} className="block hover:opacity-90">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-navy-900">
                            {item.submittedBy?.name || 'Parent'}
                          </p>
                          <p className="text-xs text-navy-400">
                            {item.category}
                            {item.aboutStudent ? ` · ${item.aboutStudent.fullName}` : ''}
                          </p>
                        </div>
                        <StatusBadge status={item.status} />
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-navy-500">{item.description}</p>
                      <p className="mt-1 text-[11px] text-navy-400">
                        {formatDateTime(item.submittedAt)} · {item.satisfactionRating}/5
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title="No feedback submitted yet"
                description="Parent submissions will appear here as they arrive."
              />
            )}
          </div>
        </section>

        <div className="space-y-4">
          <section className="pv-card">
            <h2 className="text-sm font-semibold text-navy-900">Feedback by topic</h2>
            <div className="mt-3">
              {overview.byTopic?.length ? (
                <ul className="space-y-2">
                  {overview.byTopic.map((topic) => {
                    const max = Math.max(...overview.byTopic.map((t) => t.count), 1);
                    return (
                      <li key={topic.category}>
                        <div className="mb-1 flex justify-between gap-2 text-xs">
                          <span className="text-navy-700">{topic.category}</span>
                          <span className="font-semibold text-navy-900">{topic.count}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-cream-200">
                          <div
                            className="h-full rounded-full bg-navy-700"
                            style={{ width: `${(topic.count / max) * 100}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EmptyState title="No topic data yet" description="Counts appear after feedback is submitted." />
              )}
            </div>
          </section>

          <section className="rounded-xl bg-navy-800 p-5 text-white">
            <p className="text-xs uppercase tracking-wide text-white/60">Pending registrations</p>
            <p className="mt-2 text-3xl font-bold">{overview.pendingUsers}</p>
            <p className="mt-1 text-sm text-white/70">Guardian accounts awaiting verification</p>
            <Link
              to="/admin/users"
              className="mt-4 inline-flex rounded-lg bg-white px-3 py-2 text-sm font-semibold text-navy-900"
            >
              Review users
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
