import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { api } from '../../../infrastructure/api.js';
import { formatDateTime } from '../../../domain/feedback.js';
import AlertBanner from '../../components/AlertBanner.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import LoadingState from '../../components/LoadingState.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';

function TimelineRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-cream-200 py-2 last:border-0">
      <span className="text-xs text-navy-400">{label}</span>
      <span className="text-right text-xs font-medium text-navy-800">{formatDateTime(value)}</span>
    </div>
  );
}

export default function MyFeedbackDetailPage() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    api
      .get(`/feedback/${id}`)
      .then((data) => {
        if (active) setItem(data.feedback);
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
          setItem(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <LoadingState label="Loading feedback…" />;

  if (error || !item) {
    return (
      <div className="mx-auto max-w-3xl">
        <Link to="/my-feedback" className="inline-flex items-center gap-1 text-sm text-navy-600">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to my feedback
        </Link>
        <div className="mt-4">
          <AlertBanner message={error || 'Feedback not found'} />
          <EmptyState
            title="Unable to open this submission"
            description="It may have been removed, or it does not belong to your account."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/my-feedback" className="inline-flex items-center gap-1 text-sm text-navy-600">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to my feedback
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="pv-page-title">{item.category}</h1>
          {item.subject ? <p className="mt-1 text-sm text-navy-600">{item.subject}</p> : null}
          {item.aboutStudent ? (
            <p className="mt-1 text-sm text-navy-400">
              About {item.aboutStudent.fullName} — Grade {item.aboutStudent.grade}{' '}
              {item.aboutStudent.section}, Roll {item.aboutStudent.rollNumber}
            </p>
          ) : (
            <p className="mt-1 text-sm text-navy-400">School-wide feedback</p>
          )}
          {item.academicSubject ? (
            <p className="mt-1 text-sm font-medium text-navy-600">
              Subject: {item.academicSubject}
              {item.targetTeacher?.name ? ` · Sent to ${item.targetTeacher.name}` : ''}
            </p>
          ) : null}
        </div>
        <StatusBadge status={item.status} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_14rem]">
        <div className="space-y-4">
          <section className="pv-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-navy-900">Your message</p>
              <p className="text-xs text-navy-400">
                Satisfaction: {item.satisfactionRating}/5
                {item.isAnonymous ? ' · Anonymous' : ''}
              </p>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-navy-700">
              {item.description}
            </p>
          </section>

          <section className="pv-card">
            <h2 className="text-sm font-semibold text-navy-900">Conversation</h2>
            <div className="mt-3">
              {item.replies?.length ? (
                <ul className="space-y-3">
                  {item.replies.map((reply) => (
                    <li key={reply.id} className="rounded-lg border border-cream-200 bg-cream/40 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-navy-800">
                          {reply.author?.name || 'School staff'}
                          <span className="ml-1.5 font-normal capitalize text-navy-400">
                            · {reply.author?.role || 'staff'}
                          </span>
                        </p>
                        <p className="text-[11px] text-navy-400">
                          {formatDateTime(reply.createdAt)}
                        </p>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-navy-700">{reply.body}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  title="No replies yet"
                  description="When school staff respond, their messages will appear in this thread."
                />
              )}
            </div>
          </section>
        </div>

        <aside className="pv-card h-fit">
          <h2 className="text-sm font-semibold text-navy-900">Timeline</h2>
          <div className="mt-2">
            <TimelineRow label="Submitted" value={item.submittedAt} />
            <TimelineRow label="First viewed by staff" value={item.firstViewedAt} />
            <TimelineRow label="First reply" value={item.respondedAt} />
            <TimelineRow label="Resolved" value={item.resolvedAt} />
          </div>
        </aside>
      </div>
    </div>
  );
}
