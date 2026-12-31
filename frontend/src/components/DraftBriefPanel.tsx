import { useState } from 'react';
import { Check, Copy, FileText, Plus, Trash2 } from 'lucide-react';
import type { DeliverableItem, DraftBrief } from '../types/brief';

interface DraftBriefPanelProps {
  brief: DraftBrief;
  onUpdateBrief: (updated: DraftBrief) => void;
  onCopyBrief: () => void;
  onCopyChecklist: () => void;
}

export function DraftBriefPanel({
  brief,
  onUpdateBrief,
  onCopyBrief,
  onCopyChecklist,
}: DraftBriefPanelProps) {
  const [newDeliverable, setNewDeliverable] = useState('');

  const handleToggleDone = (id: string) => {
    onUpdateBrief({
      ...brief,
      deliverables: brief.deliverables.map((d) =>
        d.id === id ? { ...d, done: !d.done } : d
      ),
    });
  };

  const handleToggleStatus = (id: string) => {
    onUpdateBrief({
      ...brief,
      deliverables: brief.deliverables.map((d) =>
        d.id === id
          ? { ...d, status: d.status === 'Confirmed' ? 'To be confirmed' : 'Confirmed' }
          : d
      ),
    });
  };

  const handleEditDeliverable = (id: string, text: string) => {
    onUpdateBrief({
      ...brief,
      deliverables: brief.deliverables.map((d) => (d.id === id ? { ...d, text } : d)),
    });
  };

  const handleDeleteDeliverable = (id: string) => {
    onUpdateBrief({
      ...brief,
      deliverables: brief.deliverables.filter((d) => d.id !== id),
    });
  };

  const handleAddDeliverable = () => {
    const trimmed = newDeliverable.trim();
    if (!trimmed) return;
    const item: DeliverableItem = {
      id: `del-custom-${Date.now()}`,
      text: trimmed,
      status: 'To be confirmed',
      done: false,
    };
    onUpdateBrief({
      ...brief,
      deliverables: [...brief.deliverables, item],
    });
    setNewDeliverable('');
  };

  return (
    <div className="editorial-card rounded-3xl border border-[#13203A]/10 overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 bg-gradient-to-r from-[#13203A] to-[#233659] text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#F8D9B0]/15 text-[#F8D9B0] flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold leading-tight">
              Editable Draft Brief
            </h2>
            <p className="text-[11px] text-slate-300">
              Click any field to edit · confirmed details only
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCopyBrief}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 active:scale-[0.98] transition-all"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy Brief
          </button>
          <button
            type="button"
            onClick={onCopyChecklist}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 border border-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 active:scale-[0.98] transition-all"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy Checklist
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="p-5 space-y-5">
        <div>
          <label
            htmlFor="brief-summary"
            className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
          >
            <span>Project Summary</span>
            <span className="text-[10px] normal-case font-semibold text-emerald-700">
              From confirmed quotes
            </span>
          </label>
          <textarea
            id="brief-summary"
            value={brief.summary}
            onChange={(e) => onUpdateBrief({ ...brief, summary: e.target.value })}
            rows={3}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 leading-relaxed focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all resize-y"
          />
        </div>

        {/* Deliverables */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Deliverables Checklist
            </span>
            <span className="text-[11px] text-slate-400">
              Click pill to toggle status
            </span>
          </div>

          <ul className="space-y-2">
            {brief.deliverables.map((item) => (
              <li
                key={item.id}
                className="group flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3 py-2 hover:bg-white hover:border-slate-300 transition-all"
              >
                <button
                  type="button"
                  onClick={() => handleToggleDone(item.id)}
                  aria-label={item.done ? 'Mark incomplete' : 'Mark complete'}
                  className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                    item.done
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-300 bg-white hover:border-emerald-600'
                  }`}
                >
                  {item.done && <Check className="w-3 h-3 stroke-[3]" />}
                </button>

                <input
                  type="text"
                  value={item.text}
                  onChange={(e) => handleEditDeliverable(item.id, e.target.value)}
                  className={`flex-1 min-w-0 bg-transparent text-sm px-1 py-0.5 rounded focus:bg-slate-50 focus:outline-none ${
                    item.done ? 'line-through text-slate-400' : 'text-slate-900 font-medium'
                  }`}
                />

                <button
                  type="button"
                  onClick={() => handleToggleStatus(item.id)}
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold transition-colors ${
                    item.status === 'Confirmed'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-amber-100 text-amber-900 border-amber-300 hover:bg-amber-200'
                  }`}
                >
                  {item.status}
                </button>

                <button
                  type="button"
                  onClick={() => handleDeleteDeliverable(item.id)}
                  aria-label="Remove deliverable"
                  className="opacity-30 group-hover:opacity-100 text-slate-400 hover:text-red-600 p-1 rounded transition-all shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-2.5 flex items-center gap-2">
            <input
              type="text"
              value={newDeliverable}
              onChange={(e) => setNewDeliverable(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddDeliverable();
                }
              }}
              placeholder="Add deliverable (defaults to To be confirmed)..."
              className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/15"
            />
            <button
              type="button"
              onClick={handleAddDeliverable}
              disabled={!newDeliverable.trim()}
              className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-semibold text-navy hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </div>

        {/* Constraints / Dates */}
        <div>
          <label
            htmlFor="brief-constraints"
            className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
          >
            Constraints / Dates
          </label>
          <textarea
            id="brief-constraints"
            value={brief.constraintsAndDates}
            onChange={(e) =>
              onUpdateBrief({ ...brief, constraintsAndDates: e.target.value })
            }
            rows={2}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 leading-relaxed focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all resize-y"
          />
        </div>

        {/* Extra Brief Fields from FastAPI schema */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(
            [
              { key: 'contentOwnership', label: 'Content Owner' },
              { key: 'responsiveness', label: 'Responsiveness' },
              { key: 'revisions', label: 'Revisions' },
            ] as const
          ).map(({ key, label }) => {
            const val = brief[key];
            const isTbc = /to be confirmed/i.test(val);
            return (
              <div key={key}>
                <div className="flex items-center justify-between gap-1 mb-1">
                  <label
                    htmlFor={`brief-${key}`}
                    className="text-[11px] font-bold uppercase tracking-wider text-slate-500"
                  >
                    {label}
                  </label>
                  {isTbc && (
                    <span className="h-2 w-2 rounded-full bg-amber-500" title="To be confirmed" />
                  )}
                </div>
                <input
                  id={`brief-${key}`}
                  type="text"
                  value={val}
                  onChange={(e) => onUpdateBrief({ ...brief, [key]: e.target.value })}
                  className={`w-full rounded-xl border px-3 py-2 text-xs font-medium focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/10 transition-all ${
                    isTbc
                      ? 'border-amber-200 bg-amber-50/70 text-amber-900'
                      : 'border-slate-200 bg-slate-50/70 text-slate-900'
                  }`}
                />
              </div>
            );
          })}
        </div>

        {/* Definition of Done */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="brief-dod"
              className="text-xs font-bold uppercase tracking-wider text-slate-500"
            >
              Definition of Done
            </label>
            {/to be confirmed/i.test(brief.definitionOfDone) && (
              <span className="rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                To be confirmed
              </span>
            )}
          </div>
          <textarea
            id="brief-dod"
            value={brief.definitionOfDone}
            onChange={(e) =>
              onUpdateBrief({ ...brief, definitionOfDone: e.target.value })
            }
            rows={2}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 leading-relaxed focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all resize-y"
          />
        </div>
      </div>
    </div>
  );
}
