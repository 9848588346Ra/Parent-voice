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

export function scopeFromCategory(category) {
  if (CHILD_SPECIFIC_CATEGORIES.includes(category)) return 'child_specific';
  if (INSTITUTIONAL_CATEGORIES.includes(category)) return 'institutional';
  return null;
}

export const USER_ROLES = ['parent', 'teacher', 'admin'];
export const USER_STATUSES = ['pending', 'active', 'suspended'];

export const FEEDBACK_STATUSES = ['new', 'viewed', 'in_review', 'resolved'];
export const FEEDBACK_SCOPES = ['child_specific', 'institutional'];

export const NOTIFICATION_PRIORITIES = ['low', 'normal', 'high', 'critical'];
export const NOTIFICATION_TYPES = [
  'feedback_submitted',
  'feedback_reply',
  'feedback_status',
  'account',
  'system',
  'message',
];
