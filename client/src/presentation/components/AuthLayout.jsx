import { GraduationCap } from 'lucide-react';

export default function AuthLayout({ eyebrow, title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen items-stretch justify-center bg-cream p-3 sm:items-center sm:p-8">
      <div className="flex w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-panel md:grid md:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)]">
        <aside className="flex flex-col justify-between gap-5 bg-gradient-to-b from-navy-700 via-navy-800 to-navy-900 p-5 text-white sm:gap-10 sm:p-10">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-white/10">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-bold">ParentVoice</span>
          </div>

          <div>
            <h1 className="text-2xl font-bold leading-tight sm:text-4xl">
              Digital Parent
              <span className="block text-white/60">Feedback Portal</span>
            </h1>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/70 sm:mt-4">
              Share structured feedback on your child&apos;s progress, wellbeing and the school
              environment — and follow the school&apos;s response.
            </p>
          </div>

          <p className="hidden text-xs leading-relaxed text-white/60 sm:block">
            Feedback you submit is visible to school administrators, and to your child&apos;s class
            teacher when it concerns your child.
          </p>
        </aside>

        <main className="p-5 sm:p-10">
          {eyebrow ? (
            <p className="text-xs font-semibold uppercase tracking-wider text-navy-500">
              {eyebrow}
            </p>
          ) : null}
          <h2 className="mt-2 text-xl font-bold text-navy-900 sm:text-2xl">{title}</h2>
          {subtitle ? <p className="mt-1 text-sm text-navy-400">{subtitle}</p> : null}

          <div className="mt-5 sm:mt-6">{children}</div>

          {footer ? <div className="mt-5 text-sm text-navy-400 sm:mt-6">{footer}</div> : null}
        </main>
      </div>
    </div>
  );
}
