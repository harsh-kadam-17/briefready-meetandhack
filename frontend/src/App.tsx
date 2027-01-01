import { useCallback, useEffect, useRef, useState } from 'react';
import { FileText, MessageCircleQuestion, ShieldCheck } from 'lucide-react';
import { HeaderHero } from './components/HeaderHero';
import { EmptyState } from './components/EmptyState';
import { LoadingSkeleton } from './components/LoadingSkeleton';
import { PinnedOriginalText } from './components/PinnedOriginalText';
import { TriageColumns, type ActiveTriageTab } from './components/TriageColumns';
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

type OutputTab = 'brief' | 'questions';

function pickInitialTriageTab(analysis: AnalysisResult): ActiveTriageTab {
  if (analysis.confirmed.length > 0) return 'confirmed';
  if (analysis.unclear.length > 0) return 'unclear';
  if (analysis.missing.length > 0) return 'missing';
  return 'blocked';
}

export default function App() {
  const [inputText, setInputText] = useState('');
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canOfferDemoFallback, setCanOfferDemoFallback] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTriageTab>('unclear');
  const [outputTab, setOutputTab] = useState<OutputTab>('brief');
  const [missingPulse, setMissingPulse] = useState(false);
  const [activeQuote, setActiveQuote] = useState<string | null>(null);
  const [challengedIds, setChallengedIds] = useState<Set<string>>(new Set());
  const [recentlyMovedIds, setRecentlyMovedIds] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Synchronous ref guards prevent double-click races on Analyze & Challenge
  const analyzingRef = useRef(false);
  const challengedRef = useRef<Set<string>>(new Set());
  const toastTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);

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
      if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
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
        setActiveTab(pickInitialTriageTab(analysis));
        setOutputTab('brief');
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
        setMissingPulse(true);
        if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
        pulseTimerRef.current = window.setTimeout(() => setMissingPulse(false), 1800);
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

            {/* Compact Tabbed 3+1 Workspace */}
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
              {/* 4 Interactive Tab Blocks: Confirmed | Unclear | Missing | Blocked */}
              <div className="space-y-4">
                <div
                  role="tablist"
                  aria-label="Analysis categories"
                  className="grid grid-cols-2 sm:grid-cols-4 gap-3"
                >
                  {(
                    [
                      {
                        id: 'confirmed' as const,
                        label: 'Confirmed',
                        sub: 'Clear facts',
                        value: result.confirmed.length,
                        activeClass:
                          'bg-[#0D7A5F] border-[#0D7A5F] text-white shadow-md ring-2 ring-[#0D7A5F]/25',
                        idleClass:
                          'text-[#0D7A5F] border-[#0D7A5F]/25 bg-[#F0FAF5] hover:border-[#0D7A5F]/60',
                        subActive: 'text-emerald-100',
                        pulse: false,
                      },
                      {
                        id: 'unclear' as const,
                        label: 'Unclear',
                        sub: 'Vague words',
                        value: result.unclear.length,
                        activeClass:
                          'bg-[#C26D1F] border-[#C26D1F] text-white shadow-md ring-2 ring-[#C26D1F]/25',
                        idleClass:
                          'text-[#C26D1F] border-[#C26D1F]/25 bg-[#FFF8EC] hover:border-[#C26D1F]/60',
                        subActive: 'text-amber-50',
                        pulse: false,
                      },
                      {
                        id: 'missing' as const,
                        label: 'Missing',
                        sub: 'Not mentioned',
                        value: result.missing.length,
                        activeClass:
                          'bg-[#B83232] border-[#B83232] text-white shadow-md ring-2 ring-[#B83232]/25',
                        idleClass:
                          'text-[#B83232] border-[#B83232]/25 bg-[#FEF2F2] hover:border-[#B83232]/60',
                        subActive: 'text-red-100',
                        pulse: missingPulse,
                      },
                      {
                        id: 'blocked' as const,
                        label: 'Blocked',
                        sub: 'Guesses stopped',
                        value: result.assumptions.filter((a) => !a.challenged).length,
                        activeClass:
                          'bg-[#13203A] border-[#13203A] text-[#FDF8F2] shadow-md ring-2 ring-[#E9BE82]',
                        idleClass:
                          'text-[#13203A] border-[#E9BE82] bg-[#FFF4E3] hover:border-[#C26D1F]',
                        subActive: 'text-[#F8D9B0]',
                        pulse: false,
                      },
                    ]
                  ).map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveTab(tab.id)}
                        className={`text-left rounded-2xl border px-4 py-3 flex items-center justify-between gap-2 transition-all duration-200 cursor-pointer focus:outline-none ${
                          isActive
                            ? `${tab.activeClass} -translate-y-0.5`
                            : `${tab.idleClass} hover:-translate-y-0.5 shadow-sm`
                        } ${tab.pulse ? 'ring-4 ring-amber-400/70 scale-[1.03]' : ''}`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{tab.label}</div>
                          <div
                            className={`text-[11px] truncate ${
                              isActive ? tab.subActive : 'opacity-75'
                            }`}
                          >
                            {tab.sub}
                          </div>
                        </div>
                        <span className="font-display text-2xl font-extrabold tabular-nums shrink-0">
                          {tab.value}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Active Tab Content directly below the 4 blocks */}
                {activeTab === 'blocked' ? (
                  <div role="tabpanel" aria-label="Blocked assumptions" className="animate-fade-up">
                    <AssumptionLedger
                      assumptions={result.assumptions}
                      onChallenge={handleChallengeAssumption}
                      challengedIds={challengedIds}
                    />
                  </div>
                ) : (
                  <TriageColumns
                    activeTab={activeTab}
                    confirmed={result.confirmed}
                    unclear={result.unclear}
                    missing={result.missing}
                    activeQuote={activeQuote}
                    onSelectQuote={setActiveQuote}
                    recentlyMovedIds={recentlyMovedIds}
                    onSwitchTab={setActiveTab}
                  />
                )}
              </div>

              {/* Compact Tabbed Export Section: Draft Brief | Client Questions */}
              <section id="section-brief" aria-label="Your Draft Brief and Client Questions" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div
                    role="tablist"
                    aria-label="Output view"
                    className="inline-flex items-center rounded-full bg-[#E8E4DC]/85 p-1 border border-[#13203A]/10"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={outputTab === 'brief'}
                      onClick={() => setOutputTab('brief')}
                      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-all ${
                        outputTab === 'brief'
                          ? 'bg-[#13203A] text-white shadow-sm'
                          : 'text-[#13203A]/75 hover:text-[#13203A]'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Your Draft Brief
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={outputTab === 'questions'}
                      onClick={() => setOutputTab('questions')}
                      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-all ${
                        outputTab === 'questions'
                          ? 'bg-[#0D7A5F] text-white shadow-sm'
                          : 'text-[#13203A]/75 hover:text-[#13203A]'
                      }`}
                    >
                      <MessageCircleQuestion className="w-3.5 h-3.5" />
                      Client Questions ({result.questions.length})
                    </button>
                  </div>

                  <p className="text-xs text-slate-500 hidden sm:block">
                    Edit inline, then use the Copy buttons inside each tab.
                  </p>
                </div>

                {outputTab === 'brief' ? (
                  <div role="tabpanel" aria-label="Your Draft Brief" className="animate-fade-up">
                    <DraftBriefPanel
                      brief={result.brief}
                      onUpdateBrief={handleUpdateBrief}
                      onCopyBrief={() => void handleCopyBrief()}
                      onCopyChecklist={() => void handleCopyChecklist()}
                    />
                  </div>
                ) : (
                  <div role="tabpanel" aria-label="Questions to Ask Client" className="animate-fade-up">
                    <ClientQuestionsPanel
                      questions={result.questions}
                      onUpdateQuestions={handleUpdateQuestions}
                      onCopyQuestions={() => void handleCopyQuestions()}
                    />
                  </div>
                )}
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
