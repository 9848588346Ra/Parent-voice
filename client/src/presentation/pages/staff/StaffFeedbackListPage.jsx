import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../../infrastructure/api.js';
import { formatDateTime } from '../../../domain/feedback.js';
import AlertBanner from '../../components/AlertBanner.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import LoadingState from '../../components/LoadingState.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'viewed', label: 'Viewed' },
  { value: 'in_review', label: 'In review' },
  { value: 'resolved', label: 'Resolved' },
];

export default function StaffFeedbackListPage({
  title,
  subtitle,
  detailBasePath,
  emptyTitle = 'No feedback in the inbox',
  emptyDescription = 'When parents submit feedback you can access, it will appear here.',
}) {
  const [items, setItems] = useState(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setItems(null);
    setError('');

    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    api
      .get(`/staff/feedback${query}`)
      .then((data) => {
        if (active) setItems(data.feedback);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });

    return () => {
      active = false;
    };
  }, [status]);

  const counts = useMemo(() => {
    if (!items) return null;
    return {
      total: items.length,
      awaiting: items.filter((i) => i.status !== 'resolved').length,
    };
  }, [items]);

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="pv-page-title">{title}</h1>
          <p className="mt-1 text-sm text-navy-400">{subtitle}</p>
        </div>
        {counts ? (
          <p className="text-xs text-navy-400">
            {counts.total} shown · {counts.awaiting} open
          </p>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <button
            key={filter.value || 'all'}
            type="button"
            onClick={() => setStatus(filter.value)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              status === filter.value
                ? 'bg-navy-800 text-white'
                : 'bg-white text-navy-600 ring-1 ring-cream-200 hover:bg-cream'
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <AlertBanner message={error} />

      <div className="mt-5">
        {items === null && !error ? (
          <LoadingState label="Loading inbox…" />
        ) : items?.length ? (
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.id}>
                <Link
                  to={`${detailBasePath}/${item.id}`}
                  className="pv-card block transition hover:border-navy-300"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-navy-900">{item.category}</p>
                      {item.subject ? (
                        <p className="mt-0.5 text-sm text-navy-600">{item.subject}</p>
                      ) : null}
                      <p className="mt-1 text-xs text-navy-400">
                        From {item.submittedBy?.name || 'Parent'}
                        {item.aboutStudent
                          ? ` · About ${item.aboutStudent.fullName} (Grade ${item.aboutStudent.grade} ${item.aboutStudent.section})`
                          : ' · School-wide'}
                      </p>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm text-navy-500">{item.description}</p>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-navy-400">
                    <span>{formatDateTime(item.submittedAt)}</span>
                    <span>
                      {item.publicReplyCount} public · {item.internalNoteCount} internal
                    </span>
                    <span>Rating {item.satisfactionRating}/5</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : !error ? (
          <EmptyState title={emptyTitle} description={emptyDescription} />
        ) : null}
      </div>
    </div>
  );
}
