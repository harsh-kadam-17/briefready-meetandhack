import { ArrowRight, CheckCircle2, Compass, Repeat, ShieldAlert } from 'lucide-react';

interface EmptyStateProps {
  onQuickDemo: () => void;
}

export function EmptyState({ onQuickDemo }: EmptyStateProps) {
  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-12 pb-16 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#C26D1F] font-semibold mb-1">
            Before you quote
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#13203A]">
            Fact on the left. Guesses exposed in plain sight.
          </h2>
        </div>

        <button
          type="button"
          onClick={onQuickDemo}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#13203A] px-5 py-2.5 text-sm font-semibold text-[#FDF8F2] hover:bg-[#0D7A5F] shadow-sm transition-all shrink-0"
        >
          Run PS Example
          <ArrowRight className="w-4 h-4 text-[#F8D9B0]" />
        </button>
      </div>

      {/* Warm Editorial Bento Preview */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        <div className="md:col-span-5 editorial-card editorial-card-lift anim-stagger-1 rounded-3xl border border-[#13203A]/[0.08] p-6 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF2F2] border border-[#F5C2C2] px-3 py-1 text-[11px] font-semibold text-[#B83232] mb-4">
              Typical AI Brief
            </div>
            <p className="text-xs text-slate-500 mb-4">
              From <span className="font-medium text-[#13203A]">“Build a modern website quickly.”</span>
            </p>
            <div className="space-y-2.5">
              {[
                { label: 'Scope', value: '5-page responsive site', tag: 'Invented' },
                { label: 'Timeline', value: '2 weeks turnaround', tag: 'Invented' },
                { label: 'Content', value: 'Client writes all copy', tag: 'Invented' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-[#FBF7F4] border border-[#EEDBD4] px-4 py-3"
                >
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      {item.label}
                    </div>
                    <div className="text-sm font-semibold text-[#13203A]">{item.value}</div>
                  </div>
                  <span className="font-mono text-[10px] font-semibold text-[#B83232]">
                    {item.tag}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="md:col-span-7 editorial-card editorial-card-lift anim-stagger-2 rounded-3xl border border-[#0D7A5F]/20 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] border border-[#A7E3C9] px-3 py-1 text-[11px] font-semibold text-[#0D7A5F]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                BriefReady Output
              </span>
              <span className="font-mono text-[11px] text-slate-400">3+1 workspace</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
              <div className="rounded-2xl bg-[#F0FAF5] border border-[#CBEBDA] p-4">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#0D7A5F] font-semibold mb-1">
                  Confirmed
                </div>
                <div className="text-sm font-bold text-[#13203A]">0 Items</div>
                <p className="text-[11px] text-[#0D7A5F] mt-1">Nothing explicit yet</p>
              </div>
              <div className="rounded-2xl bg-[#FFF8EC] border border-[#F3D7AA] p-4">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#C26D1F] font-semibold mb-1">
                  Unclear
                </div>
                <div className="text-sm font-bold text-[#13203A]">“modern”, “quickly”</div>
                <p className="text-[11px] text-[#9A5518] mt-1">2 vague terms flagged</p>
              </div>
              <div className="rounded-2xl bg-[#FEF2F2] border border-[#F4CBCB] p-4">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#B83232] font-semibold mb-1">
                  Missing
                </div>
                <div className="text-sm font-bold text-[#13203A]">7 Scope Areas</div>
                <p className="text-[11px] text-[#9B2C2C] mt-1">Pages, copy, deadline, DoD</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-r from-[#13203A] via-[#1C2F52] to-[#273B60] text-[#FDF8F2] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="animate-float-gentle w-9 h-9 rounded-xl bg-[#F8D9B0]/15 text-[#F8D9B0] flex items-center justify-center shrink-0">
                <ShieldAlert className="w-4 h-4" />
              </span>
              <div>
                <div className="text-sm font-bold">7 Assumptions Blocked in Ledger</div>
                <div className="text-[11px] text-white/70">
                  4 High · 3 Medium excluded until confirmed
                </div>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#F8D9B0]">
              <Repeat className="w-3.5 h-3.5" />
              Challenge → Missing
            </span>
          </div>
        </div>
      </div>

      {/* Subtle Bottom Ethos */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <Compass className="w-3.5 h-3.5 text-[#0D7A5F]" />
          Verbatim quote verification
        </span>
        <span className="text-slate-300">·</span>
        <span>Idempotent Challenge loop</span>
        <span className="text-slate-300">·</span>
        <span>Inline-editable brief &amp; 1-click Copy exports</span>
      </div>
    </section>
  );
}
