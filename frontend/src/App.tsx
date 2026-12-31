import { useCallback, useEffect, useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { HeaderHero } from './components/HeaderHero';
import { EmptyState } from './components/EmptyState';
import { LoadingSkeleton } from './components/LoadingSkeleton';
import { PinnedOriginalText } from './components/PinnedOriginalText';
import { TriageColumns } from './components/TriageColumns';
import { AssumptionLedger } from './components/AssumptionLedger';
import { DraftBriefPanel } from './components/DraftBriefPanel';
import { ClientQuestionsPanel } from './components/ClientQuestionsPanel';
import { Toast, type ToastMessage } from './components/Toast';
import { SAMPLE_PRESETS } from './data/presets';
import { analyzeClientRequest, IS_LIVE_API_CONFIGURED } from './lib/api';
import {
  copyToClipboard,
  formatBriefText,
  formatChecklistText,
  formatQuestionsText,
  sortQuestionsByPriority,
} from './lib/format';
import type { AnalysisResult, ClientQuestion, DraftBrief, MissingItem, SamplePreset } from './types/brief';

export default function App() {
  const [inputText, setInputText] = useState('');
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canOfferDemoFallback, setCanOfferDemoFallback] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [activeQuote, setActiveQuote] = useState<string | null>(null);
  const [challengedIds, setChallengedIds] = useState<Set<string>>(new Set());
  const [recentlyMovedIds, setRecentlyMovedIds] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Synchronous ref guards prevent double-click races on Analyze & Challenge
  const analyzingRef = useRef(false);
  const challengedRef = useRef<Set<string>>(new Set());
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, tone: 'success' | 'info' = 'success') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const runAnalysis = useCallback(
    async (textToAnalyze: string, options?: { forceDemo?: boolean }) => {
      if (analyzingRef.current) return;

      const trimmed = textToAnalyze.trim();
      if (!trimmed) {
        setError('Please paste a client request or pick one of the 3 sample presets below.');
        setCanOfferDemoFallback(false);
        return;
      }

      analyzingRef.current = true;
      setIsLoading(true);
      setError(null);
      setCanOfferDemoFallback(false);
      setActiveQuote(null);
      challengedRef.current = new Set();
      setChallengedIds(new Set());
      setRecentlyMovedIds(new Set());

      try {
        const analysis = await analyzeClientRequest(trimmed, options);
        setResult(analysis);
        if (options?.forceDemo) {
          showToast('Loaded in local demo mode', 'info');
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unexpected error while analyzing request. Please try again.';
        setError(message);
        setCanOfferDemoFallback(IS_LIVE_API_CONFIGURED);
      } finally {
        analyzingRef.current = false;
        setIsLoading(false);
      }
    },
    [showToast]
  );

  const handleAnalyze = () => {
    void runAnalysis(inputText);
  };

  const handleRunDemoFallback = () => {
    void runAnalysis(inputText, { forceDemo: true });
  };

  const handleClear = () => {
    if (isLoading) return;
    setInputText('');
    setActivePresetId(null);
    setError(null);
    setCanOfferDemoFallback(false);
    setResult(null);
    setActiveQuote(null);
    challengedRef.current = new Set();
    setChallengedIds(new Set());
    setRecentlyMovedIds(new Set());
  };

  const handleSelectPreset = (preset: SamplePreset) => {
    if (isLoading) return;
    setInputText(preset.text);
    setActivePresetId(preset.id);
    setError(null);
    setCanOfferDemoFallback(false);
    showToast(`Loaded "${preset.title}" — click Analyze Request`, 'info');
  };

  const handleQuickDemo = () => {
    const psPreset = SAMPLE_PRESETS[0];
    setInputText(psPreset.text);
    setActivePresetId(psPreset.id);
    void runAnalysis(psPreset.text);
  };

  /**
   * Idempotent Challenge Loop:
   * 1. Guards synchronously via challengedRef so rapid clicks cannot duplicate entries.
   * 2. Marks the assumption as challenged (removed from active Ledger).
   * 3. Moves it into the Red Missing column with a "Challenged" source tag.
   * 4. Injects (or promotes/highlights if already present) its clarifying question in Prioritised Client Questions.
   */
  const handleChallengeAssumption = useCallback(
    (assumptionId: string) => {
      if (challengedRef.current.has(assumptionId)) return;
      challengedRef.current.add(assumptionId);

      let movedMissingId: string | null = null;
      let questionAction: 'injected' | 'highlighted' | null = null;
      let assumptionLabel = '';

      setChallengedIds(new Set(challengedRef.current));

      setResult((prev) => {
        if (!prev) return prev;
        const target = prev.assumptions.find((a) => a.id === assumptionId);
        if (!target || target.challenged) return prev;

        assumptionLabel = target.assumption;

        // 1) Mark as challenged in ledger
        const updatedAssumptions = prev.assumptions.map((a) =>
          a.id === assumptionId ? { ...a, challenged: true } : a
        );

        // 2) Add to Missing column (idempotent check)
        const alreadyMissing = prev.missing.some(
          (m) => m.challengedAssumptionId === assumptionId
        );
        const newMissingId = `miss-challenged-${assumptionId}`;
        movedMissingId = newMissingId;

        const updatedMissing: MissingItem[] = alreadyMissing
          ? prev.missing
          : [
              ...prev.missing,
              {
                id: newMissingId,
                area: target.assumption,
                description: `Unconfirmed assumption challenged by user. Clarify before quoting: "${target.question}"`,
                risk: target.risk,
                source: 'challenged',
                challengedAssumptionId: assumptionId,
              },
            ];

        // 3) Inject or highlight clarifying question (idempotent check by ID and normalized text)
        const normalizedQ = target.question.trim().toLowerCase();
        const existingIndex = prev.questions.findIndex(
          (q) =>
            q.sourceAssumptionId === assumptionId ||
            q.text.trim().toLowerCase() === normalizedQ
        );

        let updatedQuestions: ClientQuestion[];
        if (existingIndex !== -1) {
          questionAction = 'highlighted';
          updatedQuestions = prev.questions.map((q, idx) =>
            idx === existingIndex
              ? {
                  ...q,
                  source: 'Challenged',
                  sourceAssumptionId: assumptionId,
                  newlyInjected: true,
                }
              : { ...q, newlyInjected: false }
          );
        } else {
          questionAction = 'injected';
          updatedQuestions = [
            ...prev.questions.map((q) => ({ ...q, newlyInjected: false })),
            {
              id: `q-challenged-${assumptionId}`,
              text: target.question,
              priority: target.risk,
              source: 'Challenged',
              sourceAssumptionId: assumptionId,
              newlyInjected: true,
            },
          ];
        }

        return {
          ...prev,
          assumptions: updatedAssumptions,
          missing: updatedMissing,
          questions: sortQuestionsByPriority(updatedQuestions),
        };
      });

      if (movedMissingId) {
        const idToPulse = movedMissingId;
        setRecentlyMovedIds((prev) => new Set(prev).add(idToPulse));
        window.setTimeout(() => {
          setRecentlyMovedIds((prev) => {
            const next = new Set(prev);
            next.delete(idToPulse);
            return next;
          });
          setResult((prev) =>
            prev
              ? {
                  ...prev,
                  questions: prev.questions.map((q) =>
                    q.sourceAssumptionId === assumptionId
                      ? { ...q, newlyInjected: false }
                      : q
                  ),
                }
              : prev
          );
        }, 2200);
      }

      if (questionAction === 'injected') {
        showToast(`Challenged "${assumptionLabel}" → Moved to Missing & added question`, 'info');
      } else {
        showToast(`Challenged "${assumptionLabel}" → Moved to Missing & flagged question`, 'info');
      }
    },
    [showToast]
  );

  const handleUpdateBrief = useCallback((updatedBrief: DraftBrief) => {
    setResult((prev) => (prev ? { ...prev, brief: updatedBrief } : prev));
  }, []);

  const handleUpdateQuestions = useCallback((updatedQuestions: ClientQuestion[]) => {
    setResult((prev) => (prev ? { ...prev, questions: updatedQuestions } : prev));
  }, []);

  const handleCopyBrief = async () => {
    if (!result) return;
    const ok = await copyToClipboard(formatBriefText(result.brief, result.originalText));
    showToast(ok ? 'Copied! Brief is ready to paste' : 'Copy failed — please select and copy manually', ok ? 'success' : 'info');
  };

  const handleCopyChecklist = async () => {
    if (!result) return;
    const ok = await copyToClipboard(formatChecklistText(result.brief));
    showToast(ok ? 'Copied! Checklist is ready to paste' : 'Copy failed — please select and copy manually', ok ? 'success' : 'info');
  };

  const handleCopyQuestions = async () => {
    if (!result) return;
    const ok = await copyToClipboard(formatQuestionsText(result.questions));
    showToast(ok ? 'Copied! Client questions ready to send' : 'Copy failed — please select and copy manually', ok ? 'success' : 'info');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F2EE]">
      <HeaderHero
        inputText={inputText}
        onInputChange={(val) => {
          setInputText(val);
          if (error) setError(null);
          if (activePresetId) {
            const match = SAMPLE_PRESETS.find((p) => p.text === val);
            if (!match) setActivePresetId(null);
          }
        }}
        onAnalyze={handleAnalyze}
        onClear={handleClear}
        onSelectPreset={handleSelectPreset}
        onRunDemoFallback={handleRunDemoFallback}
        isLoading={isLoading}
        error={error}
        canOfferDemoFallback={canOfferDemoFallback}
        hasResult={Boolean(result)}
        activePresetId={activePresetId}
        analysisMode={result?.meta.mode ?? null}
      />

      <main className="flex-1">
        {isLoading ? (
          <LoadingSkeleton />
        ) : !result ? (
          <EmptyState onQuickDemo={handleQuickDemo} />
        ) : (
          <div className="animate-fade-up">
            {/* Pinned Original Text */}
            <PinnedOriginalText
              originalText={result.originalText}
              confirmed={result.confirmed}
              unclear={result.unclear}
              activeQuote={activeQuote}
              onSelectQuote={setActiveQuote}
            />

            {/* Main 3+1 Triage & Brief Workspace */}
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-8">
              {/* At-a-glance clickable summary strip so nothing feels overwhelming */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  {
                    label: 'Confirmed',
                    sub: 'Clear facts',
                    value: result.confirmed.length,
                    color: 'text-[#0D7A5F] border-[#0D7A5F]/20 bg-[#F0FAF5]',
                    href: '#section-triage',
                  },
                  {
                    label: 'Unclear',
                    sub: 'Vague words',
                    value: result.unclear.length,
                    color: 'text-[#C26D1F] border-[#C26D1F]/25 bg-[#FFF8EC]',
                    href: '#section-triage',
                  },
                  {
                    label: 'Missing',
                    sub: 'Not mentioned',
                    value: result.missing.length,
                    color: 'text-[#B83232] border-[#B83232]/20 bg-[#FEF2F2]',
                    href: '#section-triage',
                  },
                  {
                    label: 'Blocked',
                    sub: 'Guesses stopped',
                    value: result.assumptions.filter((a) => !a.challenged).length,
                    color: 'text-[#13203A] border-[#E9BE82] bg-[#FFF4E3]',
                    href: '#section-ledger',
                  },
                ].map((stat) => (
                  <a
                    key={stat.label}
                    href={stat.href}
                    className={`rounded-2xl border px-4 py-3 flex items-center justify-between gap-2 hover:-translate-y-0.5 transition-transform shadow-sm ${stat.color}`}
                  >
                    <div>
                      <div className="text-xs font-bold">{stat.label}</div>
                      <div className="text-[11px] opacity-75">{stat.sub}</div>
                    </div>
                    <span className="font-display text-2xl font-extrabold tabular-nums">
                      {stat.value}
                    </span>
                  </a>
                ))}
              </div>

              {/* 3 Triage Columns */}
              <TriageColumns
                confirmed={result.confirmed}
                unclear={result.unclear}
                missing={result.missing}
                activeQuote={activeQuote}
                onSelectQuote={setActiveQuote}
                recentlyMovedIds={recentlyMovedIds}
              />

              {/* Highlighted Amber Panel — Assumption Ledger */}
              <AssumptionLedger
                assumptions={result.assumptions}
                onChallenge={handleChallengeAssumption}
                challengedIds={challengedIds}
              />

              {/* Editable Draft Brief + Prioritised Client Questions */}
              <section id="section-brief" aria-label="Step 3 — Your Draft Brief and Client Questions">
                <div className="mb-4">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0D7A5F] mb-0.5">
                    Step 3 of 3
                  </p>
                  <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-navy">
                    Edit &amp; send to your client
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Customize the brief and question list, then use the Copy buttons.
                  </p>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                  <div className="xl:col-span-7">
                    <DraftBriefPanel
                      brief={result.brief}
                      onUpdateBrief={handleUpdateBrief}
                      onCopyBrief={() => void handleCopyBrief()}
                      onCopyChecklist={() => void handleCopyChecklist()}
                    />
                  </div>
                  <div className="xl:col-span-5">
                    <ClientQuestionsPanel
                      questions={result.questions}
                      onUpdateQuestions={handleUpdateQuestions}
                      onCopyQuestions={() => void handleCopyQuestions()}
                    />
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#13203A]/10 bg-[#ECE9E2]/70 py-5 px-4 sm:px-6 mt-12">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#13203A]/70">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#0D7A5F]" />
            <span className="font-semibold text-[#13203A]">BriefReady</span>
            <span className="text-[#13203A]/30">·</span>
            <span>No Silent Assumptions</span>
          </div>
          <p className="font-mono text-[11px]">Team 404-Not Found</p>
        </div>
      </footer>

      <Toast toast={toast} />
    </div>
  );
}
