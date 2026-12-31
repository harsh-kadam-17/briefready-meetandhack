import { useState } from 'react';
import { Copy, MessageCircleQuestion, Plus, Repeat, Trash2 } from 'lucide-react';
import type { ClientQuestion, RiskLevel } from '../types/brief';
import { sortQuestionsByPriority } from '../lib/format';

interface ClientQuestionsPanelProps {
  questions: ClientQuestion[];
  onUpdateQuestions: (updated: ClientQuestion[]) => void;
  onCopyQuestions: () => void;
}

const PRIORITY_STYLE: Record<RiskLevel, string> = {
  High: 'bg-red-100 text-red-800 border-red-200',
  Medium: 'bg-amber-100 text-amber-900 border-amber-300',
  Low: 'bg-slate-100 text-slate-700 border-slate-200',
};

const PRIORITY_CYCLE: Record<RiskLevel, RiskLevel> = {
  High: 'Medium',
  Medium: 'Low',
  Low: 'High',
};

export function ClientQuestionsPanel({
  questions,
  onUpdateQuestions,
  onCopyQuestions,
}: ClientQuestionsPanelProps) {
  const [newQuestion, setNewQuestion] = useState('');
  const [newPriority, setNewPriority] = useState<RiskLevel>('High');

  const sorted = sortQuestionsByPriority(questions);

  const handleEditText = (id: string, text: string) => {
    onUpdateQuestions(questions.map((q) => (q.id === id ? { ...q, text } : q)));
  };

  const handleCyclePriority = (id: string) => {
    onUpdateQuestions(
      sortQuestionsByPriority(
        questions.map((q) =>
          q.id === id ? { ...q, priority: PRIORITY_CYCLE[q.priority] } : q
        )
      )
    );
  };

  const handleDelete = (id: string) => {
    onUpdateQuestions(questions.filter((q) => q.id !== id));
  };

  const handleAdd = () => {
    const trimmed = newQuestion.trim();
    if (!trimmed) return;
    const item: ClientQuestion = {
      id: `q-custom-${Date.now()}`,
      text: trimmed,
      priority: newPriority,
      source: 'Custom',
    };
    onUpdateQuestions(sortQuestionsByPriority([...questions, item]));
    setNewQuestion('');
  };

  return (
    <div className="editorial-card rounded-3xl border border-[#0D7A5F]/15 overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 bg-gradient-to-r from-[#0D6257] to-[#0D7A5F] text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <MessageCircleQuestion className="w-4 h-4 text-[#D3F5E7]" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold leading-tight">
              Questions to Ask Client
            </h2>
            <p className="text-[11px] text-emerald-100/90">
              Most important first (High → Low)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onCopyQuestions}
          className="inline-flex items-center gap-1.5 rounded-lg bg-white text-teal-900 px-3 py-1.5 text-xs font-bold hover:bg-emerald-50 active:scale-[0.98] transition-all shadow-sm"
        >
          <Copy className="w-3.5 h-3.5" />
          Copy Questions
        </button>
      </div>

      {/* Body */}
      <div className="p-4 sm:p-5 space-y-2.5">
        {sorted.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
            No open questions. Challenge a ledger item or add one below.
          </div>
        ) : (
          <ol className="space-y-2.5">
            {sorted.map((q, idx) => (
              <li
                key={q.id}
                className={`group rounded-xl border p-3 transition-all ${
                  q.newlyInjected
                    ? 'border-amber-400 animate-row-ping shadow-sm'
                    : 'border-slate-200/80 bg-slate-50/60 hover:bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[11px] font-semibold text-slate-400">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCyclePriority(q.id)}
                      title="Click to cycle priority"
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold transition-opacity hover:opacity-80 ${
                        PRIORITY_STYLE[q.priority]
                      }`}
                    >
                      {q.priority}
                    </button>
                    {q.source === 'Challenged' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                        <Repeat className="w-2.5 h-2.5" />
                        Challenged
                      </span>
                    ) : (
                      <span className="text-[10px] font-medium text-slate-400">
                        {q.source}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(q.id)}
                    aria-label="Remove question"
                    className="opacity-30 group-hover:opacity-100 text-slate-400 hover:text-red-600 p-1 rounded transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <textarea
                  value={q.text}
                  onChange={(e) => handleEditText(q.id, e.target.value)}
                  rows={2}
                  className="w-full bg-transparent text-sm text-slate-800 leading-snug rounded-lg px-1.5 py-1 hover:bg-slate-100/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/15 resize-none transition-colors"
                />
              </li>
            ))}
          </ol>
        )}

        {/* Add Custom */}
        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2">
          <select
            value={newPriority}
            onChange={(e) => setNewPriority(e.target.value as RiskLevel)}
            aria-label="Question priority"
            className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 focus:border-emerald-600 focus:outline-none"
          >
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          <input
            type="text"
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAdd();
              }
            }}
            placeholder="Write a custom clarifying question..."
            className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/15"
          />
          <button
            type="button"
            onClick={handleAdd}
            disabled={!newQuestion.trim()}
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-navy px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
        </div>
      </div>
    </div>
  );
}
