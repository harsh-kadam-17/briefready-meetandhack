import { CheckCircle2, HelpCircle, OctagonAlert, Quote, Repeat } from 'lucide-react';
import type { ConfirmedItem, MissingItem, RiskLevel, UnclearItem } from '../types/brief';

interface TriageColumnsProps {
  confirmed: ConfirmedItem[];
  unclear: UnclearItem[];
  missing: MissingItem[];
  activeQuote: string | null;
  onSelectQuote: (quote: string | null) => void;
  recentlyMovedIds: Set<string>;
}

const RISK_PILL: Record<RiskLevel, string> = {
  High: 'bg-red-100 text-red-800',
  Medium: 'bg-amber-100 text-amber-900',
  Low: 'bg-slate-100 text-slate-700',
};

export function TriageColumns({
  confirmed,
  unclear,
  missing,
  activeQuote,
  onSelectQuote,
  recentlyMovedIds,
}: TriageColumnsProps) {
  return (
    <section aria-label="Quote triage workspace">
      <div className="flex flex-wrap items-end justify-between gap-2 mb-4">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight text-navy">
            Quote-Verified Triage
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Click any quote chip to spotlight its exact location in the pinned client request.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {/* Confirmed */}
        <div className="editorial-card editorial-card-lift anim-stagger-1 flex flex-col rounded-3xl border border-[#0D7A5F]/15 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-[#0D7A5F] to-[#138E6F] text-white">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#BCEBD9]" />
              <h3 className="text-sm font-bold tracking-tight">Confirmed</h3>
            </div>
            <span className="font-mono text-xs font-semibold bg-white/20 px-2.5 py-0.5 rounded-full">
              {confirmed.length}
            </span>
          </div>

          <div className="p-4 space-y-3 flex-1 bg-gradient-to-b from-[#F0FAF5]/80 to-[#FFFEFA]">
            {confirmed.length === 0 ? (
              <div className="rounded-xl border border-dashed border-emerald-200 p-5 text-center text-xs text-slate-500">
                No verbatim facts verified. Nothing enters the brief automatically.
              </div>
            ) : (
              confirmed.map((item) => {
                const isActive =
                  Boolean(activeQuote && item.quote) &&
                  activeQuote!.toLowerCase() === item.quote.toLowerCase();
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border bg-white p-3.5 transition-all ${
                      isActive
                        ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-sm'
                        : 'border-slate-200/80 hover:border-emerald-300 hover:shadow-sm'
                    }`}
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 mb-1">
                      {item.label}
                    </p>
                    <p className="text-sm font-semibold text-slate-900 leading-snug mb-2.5">
                      {item.detail}
                    </p>
                    {item.quote && (
                      <button
                        type="button"
                        onClick={() => onSelectQuote(isActive ? null : item.quote)}
                        className={`inline-flex items-start gap-1.5 text-left max-w-full rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          isActive
                            ? 'bg-emerald-600 text-white'
                            : 'bg-emerald-50 text-emerald-900 border border-emerald-200/80 hover:bg-emerald-100'
                        }`}
                      >
                        <Quote className={`w-3 h-3 mt-0.5 shrink-0 ${isActive ? 'text-emerald-200' : 'text-emerald-600'}`} />
                        <span className="break-words">“{item.quote}”</span>
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Unclear */}
        <div className="editorial-card editorial-card-lift anim-stagger-2 flex flex-col rounded-3xl border border-[#C26D1F]/20 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-[#C26D1F] to-[#D9822B] text-white">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-[#FDE6C4]" />
              <h3 className="text-sm font-bold tracking-tight">Unclear</h3>
            </div>
            <span className="font-mono text-xs font-semibold bg-white/20 px-2.5 py-0.5 rounded-full">
              {unclear.length}
            </span>
          </div>

          <div className="p-4 space-y-3 flex-1 bg-gradient-to-b from-[#FFF8EC]/80 to-[#FFFEFA]">
            {unclear.length === 0 ? (
              <div className="rounded-xl border border-dashed border-amber-200 p-5 text-center text-xs text-slate-500">
                No vague phrasing flagged.
              </div>
            ) : (
              unclear.map((item) => {
                const isActive =
                  Boolean(activeQuote && item.quote) &&
                  activeQuote!.toLowerCase() === item.quote.toLowerCase();
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border bg-white p-3.5 transition-all ${
                      isActive
                        ? 'border-amber-500 ring-2 ring-amber-500/20 shadow-sm'
                        : 'border-slate-200/80 hover:border-amber-300 hover:shadow-sm'
                    }`}
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800 mb-1.5">
                      {item.label}
                    </p>
                    {item.quote && (
                      <button
                        type="button"
                        onClick={() => onSelectQuote(isActive ? null : item.quote)}
                        className={`inline-flex items-start gap-1.5 text-left max-w-full rounded-lg px-2.5 py-1.5 text-xs font-mono font-semibold mb-2 transition-colors ${
                          isActive
                            ? 'bg-amber-500 text-white'
                            : 'bg-amber-50 text-amber-950 border border-amber-200 hover:bg-amber-100'
                        }`}
                      >
                        “{item.quote}”
                      </button>
                    )}
                    <p className="text-xs text-slate-600 leading-relaxed">{item.reason}</p>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Missing */}
        <div className="editorial-card editorial-card-lift anim-stagger-3 flex flex-col rounded-3xl border border-[#B83232]/20 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-[#A62D2D] to-[#C24141] text-white">
            <div className="flex items-center gap-2">
              <OctagonAlert className="w-4 h-4 text-[#FAD4D4]" />
              <h3 className="text-sm font-bold tracking-tight">Missing</h3>
            </div>
            <span className="font-mono text-xs font-semibold bg-white/20 px-2.5 py-0.5 rounded-full">
              {missing.length}
            </span>
          </div>

          <div className="p-4 space-y-3 flex-1 bg-gradient-to-b from-[#FEF2F2]/80 to-[#FFFEFA]">
            {missing.length === 0 ? (
              <div className="rounded-xl border border-dashed border-red-200 p-5 text-center text-xs text-slate-500">
                No missing scope areas detected.
              </div>
            ) : (
              missing.map((item) => {
                const isJustMoved = recentlyMovedIds.has(item.id);
                const isChallenged = item.source === 'challenged';
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border bg-white p-3.5 transition-all ${
                      isJustMoved
                        ? 'border-red-400 animate-row-ping shadow-sm'
                        : isChallenged
                          ? 'border-red-200 bg-red-50/30'
                          : 'border-slate-200/80 hover:border-red-200 hover:shadow-sm'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <span className="text-sm font-semibold text-slate-900">{item.area}</span>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${RISK_PILL[item.risk]}`}
                      >
                        {item.risk}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
                    {isChallenged && (
                      <div className="mt-2 inline-flex items-center gap-1 rounded-md bg-red-100/70 px-2 py-0.5 text-[10px] font-semibold text-red-800">
                        <Repeat className="w-3 h-3" />
                        Challenged from Ledger
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
