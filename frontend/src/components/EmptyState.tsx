import React, { useRef, useState } from 'react';
import { ArrowRight, GripVertical, ShieldAlert, Sparkles } from 'lucide-react';

interface EmptyStateProps {
  onQuickDemo: () => void;
}

const COMPARE_ROWS = [
  {
    field: 'Deliverable',
    aiValue: '5-page responsive marketing website',
    aiNote: 'Assumed scope',
    brValue: 'To be confirmed',
    brTag: 'Blocked · High',
    risk: 'high' as const,
  },
  {
    field: 'Visual Style',
    aiValue: 'Minimalist dark SaaS aesthetic',
    aiNote: 'Assumed style',
    brValue: 'Vague term: “modern”',
    brTag: 'Unclear',
    risk: 'unclear' as const,
  },
  {
    field: 'Timeline',
    aiValue: '2 weeks from kickoff',
    aiNote: 'Assumed deadline',
    brValue: 'Vague term: “quickly”',
    brTag: 'Blocked · High',
    risk: 'high' as const,
  },
  {
    field: 'Content & Copy',
    aiValue: 'Client supplies all copy & assets',
    aiNote: 'Assumed owner',
    brValue: 'To be confirmed',
    brTag: 'Blocked · High',
    risk: 'high' as const,
  },
  {
    field: 'Revisions & Handoff',
    aiValue: '1 revision round · Live deploy only',
    aiNote: 'Assumed terms',
    brValue: 'To be confirmed',
    brTag: 'Blocked · Med',
    risk: 'med' as const,
  },
];

export function EmptyState({ onQuickDemo }: EmptyStateProps) {
  const [split, setSplit] = useState(50);
  const [dragging, setDragging] = useState(false);
  const draggingRef = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);

  const updateSplitFromClientX = (clientX: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplit(Math.max(4, Math.min(96, pct)));
  };

  const handleHandlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    setDragging(true);
    updateSplitFromClientX(e.clientX);
  };

  const handleHandlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current) return;
    e.stopPropagation();
    updateSplitFromClientX(e.clientX);
  };

  const handleHandlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current) return;
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    draggingRef.current = false;
    setDragging(false);
  };

  const revealedCount = Math.max(0, Math.round((split / 100) * 7));

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-12 pb-16 anim-stagger-1">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C26D1F] font-semibold mb-1.5">
            Drag the handle · Live X-Ray
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.025em] text-[#13203A] leading-tight">
            Drag the 6-dot handle to expose every silent guess
          </h2>
        </div>

        {/* Quick Position Toggle */}
        <div className="inline-flex items-center rounded-full bg-[#E8E4DC]/80 p-1 border border-[#13203A]/10 self-start shrink-0">
          {[
            { label: 'Unchecked AI', val: 8 },
            { label: 'Split X-Ray', val: 50 },
            { label: 'BriefReady', val: 92 },
          ].map((btn) => {
            const active = Math.abs(split - btn.val) < 12;
            return (
              <button
                key={btn.label}
                type="button"
                onClick={() => setSplit(btn.val)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  active
                    ? 'bg-[#13203A] text-white shadow-sm'
                    : 'text-[#13203A]/70 hover:text-[#13203A]'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Wipe-Reveal Document Stage (normal page scroll everywhere except the 6-dot handle) */}
      <div
        ref={stageRef}
        className="relative rounded-[2rem] overflow-hidden border border-[#13203A]/15 shadow-[0_24px_60px_-20px_rgba(19,32,58,0.28)] touch-pan-y"
      >
        {/* BASE LAYER (Right / Underlying): Unchecked AI Brief — looks falsely complete */}
        <div className="bg-[#FFFEFA] p-5 sm:p-8">
          <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-200/80">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#13203A] truncate">
                  Unchecked AI Draft
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  Input: “Build a modern website quickly.”
                </div>
              </div>
            </div>
            <span className="font-mono text-[11px] text-slate-500 bg-slate-100 px-3 py-1 rounded-full shrink-0 hidden sm:inline">
              Looks complete
            </span>
          </div>

          <div className="space-y-2.5">
            {COMPARE_ROWS.map((row) => (
              <div
                key={row.field}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 rounded-2xl bg-slate-50/90 border border-slate-200/70 px-4 py-3"
              >
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400 sm:w-40 shrink-0">
                  {row.field}
                </span>
                <span className="text-sm font-semibold text-slate-800 flex-1">
                  {row.aiValue}
                </span>
                <span className="font-mono text-[11px] text-slate-400 shrink-0">
                  silent default
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* REVEAL LAYER (Left / Clipped): BriefReady Twilight X-Ray View */}
        <div
          className="absolute inset-0 bg-[#101B33] text-white p-5 sm:p-8 pointer-events-none"
          style={{
            clipPath: `inset(0 ${100 - split}% 0 0)`,
            backgroundImage:
              'radial-gradient(ellipse 60% 80% at 88% 12%, rgba(253, 214, 146, 0.16), transparent 65%), radial-gradient(ellipse 50% 60% at 10% 95%, rgba(16, 185, 129, 0.14), transparent 65%)',
          }}
        >
          <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-white/15">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-full bg-[#C26D1F]/25 border border-[#F8D9B0]/30 text-[#F8D9B0] flex items-center justify-center shrink-0">
                <ShieldAlert className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-white truncate">
                  BriefReady X-Ray
                </div>
                <div className="text-[11px] text-[#FDE6C4]/80 truncate">
                  Zero silent guesses enter the brief
                </div>
              </div>
            </div>
            <span className="font-mono text-[11px] text-[#F8D9B0] bg-white/10 border border-white/15 px-3 py-1 rounded-full shrink-0 hidden sm:inline">
              7 blocked · 2 unclear
            </span>
          </div>

          <div className="space-y-2.5">
            {COMPARE_ROWS.map((row) => (
              <div
                key={row.field}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 rounded-2xl bg-white/[0.06] border border-white/12 px-4 py-3"
              >
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400 sm:w-40 shrink-0">
                  {row.field}
                </span>
                <span className="text-sm font-semibold text-white flex-1">
                  {row.brValue}
                </span>
                <span
                  className={`font-mono text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0 self-start sm:self-auto ${
                    row.risk === 'high'
                      ? 'bg-red-500/20 text-red-200 border border-red-400/30'
                      : row.risk === 'unclear'
                        ? 'bg-amber-400/20 text-[#FDE6C4] border border-amber-300/35'
                        : 'bg-amber-500/15 text-amber-200 border border-amber-300/25'
                  }`}
                >
                  {row.brTag}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Luminous Lighthouse-Amber Divider + Exclusive 6-Dot Drag Handle */}
        <div
          className="absolute inset-y-0 z-10 w-[2px] bg-[#F8D9B0] pointer-events-none"
          style={{
            left: `${split}%`,
            boxShadow: '0 0 24px 3px rgba(248, 217, 176, 0.75)',
          }}
        >
          <button
            type="button"
            role="slider"
            aria-label="Drag handle to compare unchecked AI brief and BriefReady X-Ray view"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(split)}
            onPointerDown={handleHandlePointerDown}
            onPointerMove={handleHandlePointerMove}
            onPointerUp={handleHandlePointerUp}
            onPointerCancel={handleHandlePointerUp}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') {
                e.preventDefault();
                setSplit((s) => Math.max(4, s - 8));
              }
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                setSplit((s) => Math.min(96, s + 8));
              }
            }}
            className={`pointer-events-auto absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-11 h-11 rounded-full bg-[#13203A] border-2 border-[#F8D9B0] text-[#F8D9B0] shadow-[0_8px_24px_rgba(0,0,0,0.45)] flex items-center justify-center touch-none select-none cursor-ew-resize transition-transform duration-150 focus:outline-none focus:ring-4 focus:ring-[#F8D9B0]/45 ${
              dragging ? 'scale-110 ring-4 ring-[#F8D9B0]/40' : 'hover:scale-105'
            }`}
          >
            <GripVertical className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Live Counter + Primary Launch CTA */}
      <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-1">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1" aria-hidden="true">
            {Array.from({ length: 7 }).map((_, i) => (
              <span
                key={i}
                className={`h-2 w-5 rounded-full transition-all duration-200 ${
                  i < revealedCount
                    ? i < 4
                      ? 'bg-[#B83232]'
                      : 'bg-[#C26D1F]'
                    : 'bg-[#13203A]/12'
                }`}
              />
            ))}
          </div>
          <span className="font-mono text-xs font-semibold text-[#13203A]">
            {revealedCount}/7 assumptions caught
          </span>
        </div>

        <button
          type="button"
          onClick={onQuickDemo}
          className="btn-sheen group inline-flex items-center justify-center gap-2 rounded-full bg-[#13203A] px-6 py-3 text-sm font-semibold text-[#FDF8F2] shadow-[0_10px_24px_-8px_rgba(19,32,58,0.5)] hover:bg-[#0D7A5F] hover:-translate-y-0.5 active:translate-y-0 transition-all shrink-0"
        >
          Open Full Workspace with This Example
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </button>
      </div>
    </section>
  );
}
