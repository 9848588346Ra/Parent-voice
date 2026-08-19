import { AlertCircle } from 'lucide-react';

export default function AlertBanner({ message }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="mb-4 flex items-start gap-2 rounded-lg border border-crimson/25 bg-crimson-50 px-3.5 py-3 text-sm text-crimson-600"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
