import { Inbox } from 'lucide-react';

export default function EmptyState({ title, description, icon: Icon = Inbox, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-cream-200 bg-cream/40 px-4 py-8 text-center sm:px-6 sm:py-10">
      <span className="grid h-10 w-10 place-items-center rounded-full bg-navy-50 text-navy-600">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="mt-3 text-sm font-semibold text-navy-900">{title}</p>
      {description ? <p className="mt-1 max-w-sm text-sm text-navy-400">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
