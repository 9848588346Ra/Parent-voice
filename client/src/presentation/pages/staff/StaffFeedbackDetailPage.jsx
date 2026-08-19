import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Send } from 'lucide-react';
import { api } from '../../../infrastructure/api.js';
import { formatDateTime } from '../../../domain/feedback.js';
import AlertBanner from '../../components/AlertBanner.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import LoadingState from '../../components/LoadingState.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';

const STATUS_OPTIONS = [
  { value: 'new', label: 'New' },
  { value: 'viewed', label: 'Viewed' },
  { value: 'in_review', label: 'In review' },
  { value: 'resolved', label: 'Resolved' },
];

function TimelineRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-cream-200 py-2 last:border-0">
      <span className="text-xs text-navy-400">{label}</span>
      <span className="text-right text-xs font-medium text-navy-800">{formatDateTime(value)}</span>
    </div>
  );
}

export default function StaffFeedbackDetailPage({ listPath, listLabel }) {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [replyBody, setReplyBody] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [replyError, setReplyError] = useState('');
  const [statusError, setStatusError] = useState('');
  const [savingReply, setSavingReply] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    api
      .get(`/staff/feedback/${id}`)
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

  async function handleReply(event) {
    event.preventDefault();
    setReplyError('');
    if (!replyBody.trim()) {
      setReplyError('Reply body is required');
      return;
    }

    setSavingReply(true);
    try {
      const data = await api.post(`/staff/feedback/${id}/replies`, {
        body: replyBody.trim(),
        isInternalNote,
      });
      setItem(data.feedback);
      setReplyBody('');
      setIsInternalNote(false);
    } catch (err) {
      setReplyError(err.message);
    } finally {
      setSavingReply(false);
    }
  }

  async function handleStatusChange(status) {
    setStatusError('');
    setSavingStatus(true);
    try {
      const data = await api.patch(`/staff/feedback/${id}/status`, { status });
      setItem(data.feedback);
    } catch (err) {
      setStatusError(err.message);
    } finally {
      setSavingStatus(false);
    }
  }

  if (loading) return <LoadingState label="Opening feedback…" />;

  if (error || !item) {
    return (
      <div className="mx-auto max-w-3xl">
        <Link to={listPath} className="inline-flex items-center gap-1 text-sm text-navy-600">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {listLabel}
        </Link>
        <div className="mt-4">
          <AlertBanner message={error || 'Feedback not found'} />
          <EmptyState
            title="Unable to open this item"
            description="It may be outside your assigned classes, or it no longer exists."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <Link to={listPath} className="inline-flex items-center gap-1 text-sm text-navy-600">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {listLabel}
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="pv-page-title">{item.category}</h1>
          {item.subject ? <p className="mt-1 text-sm text-navy-600">{item.subject}</p> : null}
          {item.academicSubject ? (
            <p className="mt-1 text-sm font-medium text-navy-600">
              Subject: {item.academicSubject}
              {item.targetTeacher?.name ? ` · Assigned to ${item.targetTeacher.name}` : ''}
            </p>
          ) : null}
          <p className="mt-1 text-sm text-navy-400">
            From {item.submittedBy?.name || 'Parent'}
            {item.submittedBy?.email ? ` · ${item.submittedBy.email}` : ''}
            {item.aboutStudent
              ? ` · About ${item.aboutStudent.fullName} (Grade ${item.aboutStudent.grade} ${item.aboutStudent.section}, Roll ${item.aboutStudent.rollNumber})`
              : ' · School-wide'}
          </p>
        </div>
        <StatusBadge status={item.status} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="space-y-4">
          <section className="pv-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-navy-900">Parent message</p>
              <p className="text-xs text-navy-400">Satisfaction {item.satisfactionRating}/5</p>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-navy-700">
              {item.description}
            </p>
          </section>

          <section className="pv-card">
            <h2 className="text-sm font-semibold text-navy-900">Conversation & notes</h2>
            <div className="mt-3">
              {item.replies?.length ? (
                <ul className="space-y-3">
                  {item.replies.map((reply) => (
                    <li
                      key={reply.id}
                      className={`rounded-lg border p-3 ${
                        reply.isInternalNote
                          ? 'border-amber-200 bg-amber-50/60'
                          : 'border-cream-200 bg-cream/40'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-navy-800">
                          {reply.author?.name || 'School staff'}
                          <span className="ml-1.5 font-normal capitalize text-navy-400">
                            · {reply.author?.role || 'staff'}
                          </span>
                          {reply.isInternalNote ? (
                            <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                              Internal note
                            </span>
                          ) : null}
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
                  description="Send a public reply to the parent, or add an internal note for staff only."
                />
              )}
            </div>

            <form onSubmit={handleReply} className="mt-5 space-y-3 border-t border-cream-200 pt-4">
              <AlertBanner message={replyError} />
              <label className="pv-label" htmlFor="reply-body">
                {isInternalNote ? 'Internal note' : 'Reply to guardian'}
              </label>
              <textarea
                id="reply-body"
                rows={4}
                className="pv-input resize-y"
                placeholder={
                  isInternalNote
                    ? 'Visible to staff only — not shown to the parent.'
                    : 'Write a response — it will appear in the parent thread and alerts.'
                }
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
              />
              <label className="flex items-start gap-3 text-sm text-navy-700">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-cream-200 text-navy-800 focus:ring-navy-600"
                  checked={isInternalNote}
                  onChange={(e) => setIsInternalNote(e.target.checked)}
                />
                <span>
                  <span className="font-semibold text-navy-900">Internal note</span>
                  <span className="mt-0.5 block text-xs text-navy-500">
                    Not visible to parents. Does not set the first-response timestamp.
                  </span>
                </span>
              </label>
              <div className="flex justify-stretch sm:justify-end">
                <button type="submit" className="pv-btn-primary w-full sm:w-auto" disabled={savingReply}>
                  {savingReply ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <>
                      {isInternalNote ? 'Save note' : 'Send reply'}{' '}
                      <Send className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="pv-card">
            <h2 className="text-sm font-semibold text-navy-900">Status</h2>
            <AlertBanner message={statusError} />
            <div className="mt-3 grid gap-2">
              {STATUS_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  disabled={savingStatus || item.status === option.value}
                  onClick={() => handleStatusChange(option.value)}
                  className={`rounded-lg border px-3 py-2 text-left text-sm transition ${
                    item.status === option.value
                      ? 'border-navy-800 bg-navy-800 text-white'
                      : 'border-cream-200 bg-white text-navy-700 hover:border-navy-300'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </section>

          <section className="pv-card">
            <h2 className="text-sm font-semibold text-navy-900">Timeline</h2>
            <div className="mt-2">
              <TimelineRow label="Submitted" value={item.submittedAt} />
              <TimelineRow label="First viewed" value={item.firstViewedAt} />
              <TimelineRow label="First reply" value={item.respondedAt} />
              <TimelineRow label="Resolved" value={item.resolvedAt} />
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
