import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquarePlus } from 'lucide-react';
import { api } from '../../../infrastructure/api.js';
import { formatDateTime } from '../../../domain/feedback.js';
import AlertBanner from '../../components/AlertBanner.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import LoadingState from '../../components/LoadingState.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';

export default function MyFeedbackPage() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/feedback/mine')
      .then((data) => {
        if (active) setItems(data.feedback);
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
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="pv-page-title">My feedback</h1>
          <p className="mt-1 text-sm text-navy-400">
            Track your submissions and the school&apos;s replies.
          </p>
        </div>
        <Link to="/feedback" className="pv-btn-primary w-full sm:w-auto">
          <MessageSquarePlus className="h-4 w-4" aria-hidden="true" /> Give feedback
        </Link>
      </div>

      <AlertBanner message={error} />

      <div className="mt-6">
        {items === null && !error ? (
          <LoadingState label="Loading your feedback…" />
        ) : items?.length ? (
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.id}>
                <Link
                  to={`/my-feedback/${item.id}`}
                  className="pv-card block transition hover:border-navy-300"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-navy-900">{item.category}</p>
                      {item.subject ? (
                        <p className="mt-0.5 text-sm text-navy-600">{item.subject}</p>
                      ) : null}
                      {item.aboutStudent ? (
                        <p className="mt-1 text-xs text-navy-400">
                          About {item.aboutStudent.fullName} — Grade {item.aboutStudent.grade}{' '}
                          {item.aboutStudent.section}
                        </p>
                      ) : (
                        <p className="mt-1 text-xs text-navy-400">School-wide feedback</p>
                      )}
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm text-navy-500">{item.description}</p>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-navy-400">
                    <span>Submitted {formatDateTime(item.submittedAt)}</span>
                    <span>
                      {item.replyCount} {item.replyCount === 1 ? 'reply' : 'replies'}
                    </span>
                    {item.isAnonymous ? <span>Submitted anonymously</span> : null}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : !error ? (
          <EmptyState
            title="No feedback submitted yet"
            description="When you share feedback with the school, it will appear here with status updates and replies."
            action={
              <Link to="/feedback" className="pv-btn-primary">
                Give feedback
              </Link>
            }
          />
        ) : null}
      </div>
    </div>
  );
}
