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
    <section id="section-triage" aria-label="What the client actually said">
      <div className="flex flex-wrap items-end justify-between gap-2 mb-4">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0D7A5F] mb-0.5">
            Step 1 of 3
          </p>
          <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-navy">
            What the client actually said
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Only clear facts go in your brief. Vague words and missing details are flagged for you.
          </p>
        </div>
      </div>

      {/* Side-by-side even on compact laptops / split screens (md:grid-cols-3) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
        {/* Confirmed */}
        <div className="editorial-card editorial-card-lift anim-stagger-1 flex flex-col rounded-2xl border border-[#0D7A5F]/15 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-[#0D7A5F] to-[#138E6F] text-white">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-[#BCEBD9] shrink-0" />
              <div className="min-w-0">
                <h3 className="text-sm font-bold leading-tight">Confirmed</h3>
                <p className="text-[10px] text-emerald-100/90 truncate">Safe to quote</p>
              </div>
            </div>
            <span className="font-mono text-xs font-semibold bg-white/20 px-2.5 py-0.5 rounded-full shrink-0">
              {confirmed.length}
            </span>
          </div>

          <div className="p-3.5 space-y-2.5 flex-1 bg-gradient-to-b from-[#F0FAF5]/80 to-[#FFFEFA] max-h-[360px] overflow-y-auto">
            {confirmed.length === 0 ? (
              <div className="h-full min-h-[120px] flex flex-col items-center justify-center rounded-xl border border-dashed border-emerald-200 bg-white/60 p-4 text-center">
                <p className="text-xs font-semibold text-[#13203A]">Nothing clear yet</p>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  Only exact facts enter your brief automatically.
                </p>
              </div>
            ) : (
              confirmed.map((item) => {
                const isActive =
                  Boolean(activeQuote && item.quote) &&
                  activeQuote!.toLowerCase() === item.quote.toLowerCase();
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border bg-white p-3 transition-all ${
                      isActive
                        ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-sm'
                        : 'border-slate-200/80 hover:border-emerald-300'
                    }`}
                  >
                    <p className="text-[13px] font-semibold text-slate-900 leading-snug mb-2">
                      {item.detail}
                    </p>
                    {item.quote && (
                      <button
                        type="button"
                        onClick={() => onSelectQuote(isActive ? null : item.quote)}
                        className={`inline-flex items-start gap-1.5 text-left max-w-full rounded-lg px-2 py-1 text-[11px] font-medium transition-colors ${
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
        <div className="editorial-card editorial-card-lift anim-stagger-2 flex flex-col rounded-2xl border border-[#C26D1F]/20 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-[#C26D1F] to-[#D9822B] text-white">
            <div className="flex items-center gap-2 min-w-0">
              <HelpCircle className="w-4 h-4 text-[#FDE6C4] shrink-0" />
              <div className="min-w-0">
                <h3 className="text-sm font-bold leading-tight">Unclear</h3>
                <p className="text-[10px] text-amber-50/90 truncate">Vague wording</p>
              </div>
            </div>
            <span className="font-mono text-xs font-semibold bg-white/20 px-2.5 py-0.5 rounded-full shrink-0">
              {unclear.length}
            </span>
          </div>

          <div className="p-3.5 space-y-2.5 flex-1 bg-gradient-to-b from-[#FFF8EC]/80 to-[#FFFEFA] max-h-[360px] overflow-y-auto">
            {unclear.length === 0 ? (
              <div className="h-full min-h-[120px] flex items-center justify-center rounded-xl border border-dashed border-amber-200 p-4 text-center text-xs text-slate-500">
                No vague words found.
              </div>
            ) : (
              unclear.map((item) => {
                const highlightWord = item.term ?? item.quote;
                const isActive =
                  Boolean(activeQuote && highlightWord) &&
                  activeQuote!.toLowerCase() === highlightWord.toLowerCase();
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border bg-white p-3 transition-all ${
                      isActive
                        ? 'border-amber-500 ring-2 ring-amber-500/20 shadow-sm'
                        : 'border-slate-200/80 hover:border-amber-300'
                    }`}
                  >
                    {highlightWord && (
                      <button
                        type="button"
                        onClick={() => onSelectQuote(isActive ? null : highlightWord)}
                        className={`inline-flex items-start text-left max-w-full rounded-md px-2 py-0.5 text-xs font-mono font-semibold mb-1.5 transition-colors ${
                          isActive
                            ? 'bg-amber-500 text-white'
                            : 'bg-amber-50 text-amber-950 border border-amber-200 hover:bg-amber-100'
                        }`}
                      >
                        “{highlightWord}”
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
        <div className="editorial-card editorial-card-lift anim-stagger-3 flex flex-col rounded-2xl border border-[#B83232]/20 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-[#A62D2D] to-[#C24141] text-white">
            <div className="flex items-center gap-2 min-w-0">
              <OctagonAlert className="w-4 h-4 text-[#FAD4D4] shrink-0" />
              <div className="min-w-0">
                <h3 className="text-sm font-bold leading-tight">Missing</h3>
                <p className="text-[10px] text-red-100/90 truncate">Not mentioned</p>
              </div>
            </div>
            <span className="font-mono text-xs font-semibold bg-white/20 px-2.5 py-0.5 rounded-full shrink-0">
              {missing.length}
            </span>
          </div>

          <div className="p-3.5 space-y-2 flex-1 bg-gradient-to-b from-[#FEF2F2]/80 to-[#FFFEFA] max-h-[360px] overflow-y-auto">
            {missing.length === 0 ? (
              <div className="h-full min-h-[120px] flex items-center justify-center rounded-xl border border-dashed border-red-200 p-4 text-center text-xs text-slate-500">
                Everything important is covered.
              </div>
            ) : (
              missing.map((item) => {
                const isJustMoved = recentlyMovedIds.has(item.id);
                const isChallenged = item.source === 'challenged';
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border bg-white p-2.5 transition-all ${
                      isJustMoved
                        ? 'border-red-400 animate-row-ping shadow-sm'
                        : isChallenged
                          ? 'border-red-200 bg-red-50/30'
                          : 'border-slate-200/80 hover:border-red-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-0.5">
                      <span className="text-xs font-semibold text-slate-900 leading-snug">
                        {item.area}
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold ${RISK_PILL[item.risk]}`}
                      >
                        {item.risk}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-snug">{item.description}</p>
                    {isChallenged && (
                      <div className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-red-100/70 px-1.5 py-0.5 text-[9px] font-semibold text-red-800">
                        <Repeat className="w-2.5 h-2.5" />
                        Moved from Ledger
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
