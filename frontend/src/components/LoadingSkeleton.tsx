import { Loader2 } from 'lucide-react';

export function LoadingSkeleton() {
  return (
    <section
      aria-live="polite"
      aria-label="Analyzing client request"
      className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6"
    >
      <div className="inline-flex items-center gap-2.5 rounded-full bg-white border border-slate-200 shadow-card px-4 py-2 text-xs font-semibold text-navy">
        <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
        Verifying verbatim quotes and building the Assumption Ledger…
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-card p-5 animate-pulse">
        <div className="h-3.5 w-36 bg-slate-200 rounded mb-3" />
        <div className="h-4 w-2/3 bg-slate-100 rounded" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 animate-pulse">
        {['bg-emerald-100', 'bg-amber-100', 'bg-red-100'].map((bg, i) => (
          <div key={i} className="rounded-2xl bg-white border border-slate-200 shadow-card overflow-hidden">
            <div className={`h-11 ${bg}`} />
            <div className="p-4 space-y-3">
              <div className="h-20 bg-slate-100 rounded-xl" />
              <div className="h-20 bg-slate-100 rounded-xl" />
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl bg-amber-50/70 border border-amber-200 shadow-card p-5 space-y-3 animate-pulse">
        <div className="h-5 w-56 bg-amber-200/80 rounded" />
        <div className="h-12 bg-white rounded-xl" />
        <div className="h-12 bg-white rounded-xl" />
      </div>
    </section>
  );
}
