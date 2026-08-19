export function homePathForRole(role) {
  if (role === 'admin') return '/admin';
  if (role === 'teacher') return '/teacher/inbox';
  return '/dashboard';
}
