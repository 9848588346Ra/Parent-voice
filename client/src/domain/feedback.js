export const CHILD_SPECIFIC_CATEGORIES = [
  'Academic progress',
  'Behaviour & wellbeing',
  'Learning support needed',
];

export const INSTITUTIONAL_CATEGORIES = [
  'School environment & facilities',
  'Transport',
  'Teacher communication',
];

export const ALL_FEEDBACK_CATEGORIES = [
  ...CHILD_SPECIFIC_CATEGORIES,
  ...INSTITUTIONAL_CATEGORIES,
];

export function isChildSpecificCategory(category) {
  return CHILD_SPECIFIC_CATEGORIES.includes(category);
}

export const STATUS_LABELS = {
  new: 'New',
  viewed: 'Viewed',
  in_review: 'In review',
  resolved: 'Resolved',
};

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
