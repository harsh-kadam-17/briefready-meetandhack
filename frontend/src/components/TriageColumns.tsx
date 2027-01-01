import { CheckCircle2, HelpCircle, OctagonAlert, Quote, Repeat } from 'lucide-react';
import type { ConfirmedItem, MissingItem, RiskLevel, UnclearItem } from '../types/brief';

export type ActiveTriageTab = 'confirmed' | 'unclear' | 'missing' | 'blocked';

interface TriageTabPanelProps {
  activeTab: Exclude<ActiveTriageTab, 'blocked'>;
  confirmed: ConfirmedItem[];
  unclear: UnclearItem[];
  missing: MissingItem[];
  activeQuote: string | null;
  onSelectQuote: (quote: string | null) => void;
  recentlyMovedIds: Set<string>;
  onSwitchTab: (tab: ActiveTriageTab) => void;
}

const RISK_PILL: Record<RiskLevel, string> = {
  High: 'bg-red-100 text-red-800',
  Medium: 'bg-amber-100 text-amber-900',
  Low: 'bg-slate-100 text-slate-700',
};

export function TriageColumns({
  activeTab,
  confirmed,
  unclear,
  missing,
  activeQuote,
  onSelectQuote,
  recentlyMovedIds,
  onSwitchTab,
}: TriageTabPanelProps) {
  if (activeTab === 'confirmed') {
    return (
      <section
        role="tabpanel"
        aria-label="Confirmed items"
        className="editorial-card rounded-2xl border border-[#0D7A5F]/20 overflow-hidden animate-fade-up"
      >
        <div className="flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-[#0D7A5F] to-[#138E6F] text-white">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#BCEBD9] shrink-0" />
            <div>
              <h2 className="text-sm font-bold leading-tight">Confirmed Facts</h2>
              <p className="text-[11px] text-emerald-100/90">
                Quote-backed details safe to include in your brief
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-semibold bg-white/20 px-2.5 py-0.5 rounded-full">
            {confirmed.length}
          </span>
        </div>

        <div className="p-4 sm:p-5 bg-gradient-to-b from-[#F0FAF5]/60 to-[#FFFEFA]">
          {confirmed.length === 0 ? (
            <div className="rounded-xl border border-dashed border-emerald-200 bg-white/80 p-6 text-center">
              <p className="text-sm font-semibold text-[#13203A]">
                Nothing explicitly confirmed yet
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                Only clear, verbatim facts enter your brief automatically. Check the other tabs to see what was vague, missing, or blocked.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                {unclear.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onSwitchTab('unclear')}
                    className="rounded-full bg-[#FFF8EC] border border-[#F3D7AA] px-3.5 py-1.5 text-xs font-semibold text-[#9A5518] hover:bg-[#FDEFD5] transition-colors"
                  >
                    View Unclear ({unclear.length})
                  </button>
                )}
                {missing.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onSwitchTab('missing')}
                    className="rounded-full bg-[#FEF2F2] border border-[#F4CBCB] px-3.5 py-1.5 text-xs font-semibold text-[#B83232] hover:bg-[#FDE2E2] transition-colors"
                  >
                    View Missing ({missing.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSwitchTab('blocked')}
                  className="rounded-full bg-[#13203A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E3156] transition-colors"
                >
                  Open Blocked Assumptions
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {confirmed.map((item) => {
                const isActive =
                  Boolean(activeQuote && item.quote) &&
                  activeQuote!.toLowerCase() === item.quote.toLowerCase();
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border bg-white p-3.5 transition-all ${
                      isActive
                        ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-sm'
                        : 'border-slate-200/80 hover:border-emerald-300'
                    }`}
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 mb-1">
                      {item.label}
                    </p>
                    <p className="text-sm font-semibold text-slate-900 leading-snug mb-2">
                      {item.detail}
                    </p>
                    {item.quote && (
                      <button
                        type="button"
                        onClick={() => onSelectQuote(isActive ? null : item.quote)}
                        className={`inline-flex items-start gap-1.5 text-left max-w-full rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                          isActive
                            ? 'bg-emerald-600 text-white'
                            : 'bg-emerald-50 text-emerald-900 border border-emerald-200/80 hover:bg-emerald-100'
                        }`}
                      >
                        <Quote
                          className={`w-3 h-3 mt-0.5 shrink-0 ${
                            isActive ? 'text-emerald-200' : 'text-emerald-600'
                          }`}
                        />
                        <span className="break-words">“{item.quote}”</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    );
  }

  if (activeTab === 'unclear') {
    return (
      <section
        role="tabpanel"
        aria-label="Unclear items"
        className="editorial-card rounded-2xl border border-[#C26D1F]/25 overflow-hidden animate-fade-up"
      >
        <div className="flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-[#C26D1F] to-[#D9822B] text-white">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-4 h-4 text-[#FDE6C4] shrink-0" />
            <div>
              <h2 className="text-sm font-bold leading-tight">Unclear Wording</h2>
              <p className="text-[11px] text-amber-50/90">
                Click any term below to highlight it inside the client&apos;s message above
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-semibold bg-white/20 px-2.5 py-0.5 rounded-full">
            {unclear.length}
          </span>
        </div>

        <div className="p-4 sm:p-5 bg-gradient-to-b from-[#FFF8EC]/60 to-[#FFFEFA]">
          {unclear.length === 0 ? (
            <div className="rounded-xl border border-dashed border-amber-200 bg-white/80 p-6 text-center text-xs text-slate-500">
              No vague words flagged in this request.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {unclear.map((item) => {
                const highlightWord = item.term ?? item.quote;
                const isActive =
                  Boolean(activeQuote && highlightWord) &&
                  activeQuote!.toLowerCase() === highlightWord.toLowerCase();
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border bg-white p-3.5 transition-all ${
                      isActive
                        ? 'border-amber-500 ring-2 ring-amber-500/20 shadow-sm'
                        : 'border-slate-200/80 hover:border-amber-300'
                    }`}
                  >
                    {highlightWord && (
                      <button
                        type="button"
                        onClick={() => onSelectQuote(isActive ? null : highlightWord)}
                        className={`inline-flex items-start text-left max-w-full rounded-md px-2.5 py-1 text-xs font-mono font-semibold mb-2 transition-colors ${
                          isActive
                            ? 'bg-amber-500 text-white'
                            : 'bg-amber-50 text-amber-950 border border-amber-200 hover:bg-amber-100'
                        }`}
                      >
                        “{highlightWord}”
                      </button>
                    )}
                    <p className="text-xs text-slate-700 leading-relaxed">{item.reason}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      role="tabpanel"
      aria-label="Missing scope areas"
      className="editorial-card rounded-2xl border border-[#B83232]/25 overflow-hidden animate-fade-up"
    >
      <div className="flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-[#A62D2D] to-[#C24141] text-white">
        <div className="flex items-center gap-2.5">
          <OctagonAlert className="w-4 h-4 text-[#FAD4D4] shrink-0" />
          <div>
            <h2 className="text-sm font-bold leading-tight">Missing Scope Areas</h2>
            <p className="text-[11px] text-red-100/90">
              Important details not mentioned in the client request
            </p>
          </div>
        </div>
        <span className="font-mono text-xs font-semibold bg-white/20 px-2.5 py-0.5 rounded-full">
          {missing.length}
        </span>
      </div>

      <div className="p-4 sm:p-5 bg-gradient-to-b from-[#FEF2F2]/60 to-[#FFFEFA]">
        {missing.length === 0 ? (
          <div className="rounded-xl border border-dashed border-red-200 bg-white/80 p-6 text-center text-xs text-slate-500">
            Everything important is covered.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {missing.map((item) => {
              const isJustMoved = recentlyMovedIds.has(item.id);
              const isChallenged = item.source === 'challenged';
              return (
                <div
                  key={item.id}
                  className={`rounded-xl border bg-white p-3 transition-all ${
                    isJustMoved
                      ? 'border-red-400 animate-row-ping shadow-sm'
                      : isChallenged
                        ? 'border-red-300 bg-red-50/40'
                        : 'border-slate-200/80 hover:border-red-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="text-xs font-bold text-slate-900 leading-snug">
                      {item.area}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${RISK_PILL[item.risk]}`}
                    >
                      {item.risk}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                  {isChallenged && (
                    <div className="mt-2 inline-flex items-center gap-1 rounded-md bg-red-100/80 px-2 py-0.5 text-[10px] font-semibold text-red-800">
                      <Repeat className="w-3 h-3" />
                      Moved from Ledger
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
