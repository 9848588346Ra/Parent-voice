import { STATUS_LABELS } from '../../domain/feedback.js';

const STYLES = {
  new: 'bg-navy-50 text-navy-800',
  viewed: 'bg-cream-100 text-navy-700',
  in_review: 'bg-amber-50 text-amber-800',
  resolved: 'bg-emerald-50 text-emerald-800',
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
        STYLES[status] || 'bg-navy-50 text-navy-800'
      }`}
    >
      {STATUS_LABELS[status] || status}
    </span>
  );
}
