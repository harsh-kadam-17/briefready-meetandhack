import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Eye, EyeOff, Pin } from 'lucide-react';
import type { ConfirmedItem, HighlightedQuote, UnclearItem } from '../types/brief';

interface PinnedOriginalTextProps {
  originalText: string;
  confirmed: ConfirmedItem[];
  unclear: UnclearItem[];
  activeQuote: string | null;
  onSelectQuote: (quote: string | null) => void;
}

interface TextSegment {
  text: string;
  highlight?: HighlightedQuote;
}

function buildHighlightedSegments(
  source: string,
  highlights: HighlightedQuote[]
): TextSegment[] {
  if (!highlights.length) return [{ text: source }];

  const lowerSource = source.toLowerCase();
  const ranges: Array<{ start: number; end: number; highlight: HighlightedQuote }> = [];

  for (const h of highlights) {
    const q = h.text.trim();
    if (!q || q.length < 2) continue;
    const idx = lowerSource.indexOf(q.toLowerCase());
    if (idx === -1) continue;
    ranges.push({ start: idx, end: idx + q.length, highlight: h });
  }

  ranges.sort((a, b) => a.start - b.start || b.end - b.start - (a.end - a.start));

  const nonOverlapping: typeof ranges = [];
  let cursor = 0;
  for (const r of ranges) {
    if (r.start >= cursor) {
      nonOverlapping.push(r);
      cursor = r.end;
    }
  }

  if (!nonOverlapping.length) return [{ text: source }];

  const segments: TextSegment[] = [];
  let pos = 0;
  for (const r of nonOverlapping) {
    if (r.start > pos) segments.push({ text: source.slice(pos, r.start) });
    segments.push({ text: source.slice(r.start, r.end), highlight: r.highlight });
    pos = r.end;
  }
  if (pos < source.length) segments.push({ text: source.slice(pos) });

  return segments;
}

export function PinnedOriginalText({
  originalText,
  confirmed,
  unclear,
  activeQuote,
  onSelectQuote,
}: PinnedOriginalTextProps) {
  const [showHighlights, setShowHighlights] = useState(true);
  const [isExpanded, setIsExpanded] = useState(true);

  const highlights = useMemo<HighlightedQuote[]>(() => {
    const items: HighlightedQuote[] = [];
    confirmed.forEach((c) => {
      if (c.quote) items.push({ text: c.quote, type: 'confirmed', label: `Confirmed: ${c.label}` });
    });
    unclear.forEach((u) => {
      const target = u.term && u.term.length >= 2 ? u.term : u.quote;
      if (target) items.push({ text: target, type: 'unclear', label: `Unclear: ${u.label}` });
    });
    return items;
  }, [confirmed, unclear]);

  const segments = useMemo(
    () => (showHighlights ? buildHighlightedSegments(originalText, highlights) : [{ text: originalText }]),
    [originalText, highlights, showHighlights]
  );

  const isLong = originalText.length > 260;

  return (
    <div className="sticky top-0 z-20 mt-6 bg-[#F4F2EE]/90 backdrop-blur-xl border-y border-[#13203A]/10 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-navy">
              <Pin className="w-3.5 h-3.5 text-emerald-600" />
              Client&apos;s Message
            </span>
            {showHighlights && (
              <div className="hidden sm:flex items-center gap-3 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded bg-emerald-200 border border-emerald-400" />
                  Clear fact
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded bg-amber-200 border border-amber-400" />
                  Needs clarity
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {activeQuote && (
              <button
                type="button"
                onClick={() => onSelectQuote(null)}
                className="rounded-lg bg-slate-100 hover:bg-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition-colors"
              >
                Clear highlight
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setShowHighlights((v) => !v);
                onSelectQuote(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:text-navy hover:bg-slate-50 transition-colors"
            >
              {showHighlights ? <Eye className="w-3 h-3 text-emerald-600" /> : <EyeOff className="w-3 h-3" />}
              {showHighlights ? 'Highlights On' : 'Highlights Off'}
            </button>
            {isLong && (
              <button
                type="button"
                onClick={() => setIsExpanded((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
              >
                {isExpanded ? (
                  <>
                    Collapse <ChevronUp className="w-3 h-3" />
                  </>
                ) : (
                  <>
                    Expand <ChevronDown className="w-3 h-3" />
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <div
          className={`rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-2.5 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap ${
            isLong && !isExpanded ? 'max-h-12 overflow-hidden' : 'max-h-32 overflow-y-auto'
          }`}
        >
          {segments.map((seg, i) => {
            if (!seg.highlight) return <React.Fragment key={i}>{seg.text}</React.Fragment>;
            const isActive =
              activeQuote && activeQuote.toLowerCase() === seg.highlight.text.toLowerCase();
            const colorClass =
              seg.highlight.type === 'confirmed'
                ? isActive
                  ? 'bg-emerald-200 text-emerald-950 ring-2 ring-emerald-500/50'
                  : 'bg-emerald-100 text-emerald-950 hover:bg-emerald-200'
                : isActive
                  ? 'bg-amber-200 text-amber-950 ring-2 ring-amber-500/50'
                  : 'bg-amber-100 text-amber-950 hover:bg-amber-200';

            return (
              <mark
                key={i}
                title={seg.highlight.label}
                onClick={() => onSelectQuote(isActive ? null : seg.highlight!.text)}
                className={`cursor-pointer rounded px-1 py-0.5 font-medium transition-all ${colorClass}`}
              >
                {seg.text}
              </mark>
            );
          })}
        </div>
      </div>
    </div>
  );
}
