import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Repeat,
} from 'lucide-react';
import type { AssumptionItem, RiskLevel } from '../types/brief';
import { countActiveAssumptions } from '../lib/format';

interface AssumptionLedgerProps {
  assumptions: AssumptionItem[];
  onChallenge: (assumptionId: string) => void;
  challengedIds: Set<string>;
}

const RISK_STYLE: Record<RiskLevel, { pill: string; dot: string }> = {
  High: { pill: 'bg-red-100 text-red-800 border-red-200', dot: 'bg-red-600' },
  Medium: { pill: 'bg-amber-100 text-amber-900 border-amber-300', dot: 'bg-amber-600' },
  Low: { pill: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-500' },
};

export function AssumptionLedger({
  assumptions,
  onChallenge,
  challengedIds,
}: AssumptionLedgerProps) {
  const [showChallengedLog, setShowChallengedLog] = useState(false);

  const counts = countActiveAssumptions(assumptions);
  const activeAssumptions = assumptions.filter((a) => !a.challenged);
  const challengedAssumptions = assumptions.filter((a) => a.challenged);
  const totalForBar = Math.max(counts.total, 1);

  return (
    <section
      id="section-ledger"
      aria-label="Assumption Ledger — Excluded from Brief"
      className="editorial-card anim-stagger-4 rounded-2xl border-2 border-[#E9BE82] overflow-hidden"
    >
      {/* Warm Lighthouse-Amber Header */}
      <div className="px-5 sm:px-6 py-4 bg-gradient-to-r from-[#FBE9CE] via-[#FFF4E3] to-[#FCEEE5] border-b border-[#EBD1AA] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#C26D1F] text-white flex items-center justify-center shadow-sm shrink-0 mt-0.5">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9A5518] mb-0.5">
              Step 2 of 3 · Assumption Ledger
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold tracking-tight text-navy">
                Guesses we blocked
              </h2>
              <span className="rounded-full bg-white/90 border border-amber-300 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                Excluded from Brief
              </span>
            </div>
            <p className="text-xs text-amber-950/80 mt-0.5">
              Instead of silently guessing these, we kept them out. Click <strong>Challenge</strong> to move one to Missing and add its question below.
            </p>
          </div>
        </div>

        {/* Visual Risk Distribution Badge */}
        <div className="rounded-xl bg-white border border-amber-200 shadow-sm px-4 py-2.5 shrink-0 min-w-[210px]">
          <div className="flex items-center justify-between gap-3 text-xs font-bold mb-1.5">
            <span className="text-red-700">{counts.high} High</span>
            <span className="text-amber-700">{counts.medium} Medium</span>
            <span className="font-mono text-[11px] text-slate-500 font-medium">Blocked</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden flex">
            {counts.high > 0 && (
              <div
                className="h-full bg-red-500 transition-all duration-300"
                style={{ width: `${(counts.high / totalForBar) * 100}%` }}
              />
            )}
            {counts.medium > 0 && (
              <div
                className="h-full bg-amber-500 transition-all duration-300"
                style={{ width: `${(counts.medium / totalForBar) * 100}%` }}
              />
            )}
            {counts.low > 0 && (
              <div
                className="h-full bg-slate-400 transition-all duration-300"
                style={{ width: `${(counts.low / totalForBar) * 100}%` }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Body */}
      {activeAssumptions.length === 0 ? (
        <div className="px-6 py-8 text-center bg-emerald-50/40">
          <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
          <p className="text-sm font-bold text-navy">Every assumption has been challenged</p>
          <p className="text-xs text-slate-600 mt-0.5">
            All blocked guesses are now tracked in Missing and Prioritised Client Questions.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-5 w-[28%]">Blocked Assumption</th>
                  <th className="py-3 px-4 w-[13%]">Risk</th>
                  <th className="py-3 px-4">Clarifying Client Question</th>
                  <th className="py-3 px-5 w-[150px] text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeAssumptions.map((item) => {
                  const isAlreadyChallenged =
                    Boolean(item.challenged) || challengedIds.has(item.id);
                  const style = RISK_STYLE[item.risk];

                  return (
                    <tr
                      key={item.id}
                      className="group hover:bg-amber-50/40 transition-colors"
                    >
                      <td className="py-3.5 px-5 align-middle">
                        <div className="text-sm font-bold text-navy">{item.assumption}</div>
                        {item.area && (
                          <div className="text-[11px] text-slate-500 mt-0.5">{item.area}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 align-middle">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${style.pill}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                          {item.risk}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 align-middle text-sm text-slate-700">
                        {item.question}
                      </td>
                      <td className="py-3.5 px-5 align-middle text-right">
                        <button
                          type="button"
                          disabled={isAlreadyChallenged}
                          onClick={() => onChallenge(item.id)}
                          className="group/btn inline-flex items-center gap-1.5 rounded-xl bg-navy px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-red-600 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.96] disabled:opacity-45 disabled:cursor-not-allowed transition-all"
                        >
                          <Repeat className="w-3.5 h-3.5 transition-transform duration-300 group-hover/btn:rotate-180" />
                          Challenge
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-slate-100">
            {activeAssumptions.map((item) => {
              const isAlreadyChallenged =
                Boolean(item.challenged) || challengedIds.has(item.id);
              const style = RISK_STYLE[item.risk];

              return (
                <div key={item.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-navy">{item.assumption}</p>
                      {item.area && <p className="text-[11px] text-slate-500">{item.area}</p>}
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold shrink-0 ${style.pill}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                      {item.risk}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700">{item.question}</p>
                  <button
                    type="button"
                    disabled={isAlreadyChallenged}
                    onClick={() => onChallenge(item.id)}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-600 disabled:opacity-45 transition-colors"
                  >
                    <Repeat className="w-3.5 h-3.5" />
                    Challenge → Move to Missing
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Compact Challenged Audit Trail */}
      {challengedAssumptions.length > 0 && (
        <div className="border-t border-amber-200/80 bg-amber-50/40 px-5 py-3">
          <button
            type="button"
            onClick={() => setShowChallengedLog((v) => !v)}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-navy transition-colors"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              {challengedAssumptions.length} challenged{' '}
              {challengedAssumptions.length === 1 ? 'item' : 'items'} moved to Missing &amp; Questions
            </span>
            {showChallengedLog ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showChallengedLog && (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {challengedAssumptions.map((item) => (
                <span
                  key={item.id}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs text-slate-600"
                >
                  <span className="font-medium">{item.assumption}</span>
                  <span className="text-[10px] font-bold text-red-700">→ Missing</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
