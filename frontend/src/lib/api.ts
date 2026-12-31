import type {
  AnalysisResult,
  AssumptionItem,
  ClientQuestion,
  ConfirmedItem,
  DeliverableItem,
  MissingItem,
  RiskLevel,
  UnclearItem,
} from '../types/brief';
import { runDemoAnalysis } from './demoAnalyzer';
import { sortQuestionsByPriority } from './format';

const RAW_API_URL = import.meta.env.VITE_API_URL?.trim() || '';
export const API_BASE_URL = RAW_API_URL.replace(/\/+$/, '');
export const IS_LIVE_API_CONFIGURED = Boolean(API_BASE_URL);

function normalizeRisk(value: unknown): RiskLevel {
  const s = String(value ?? '').toLowerCase();
  if (s.includes('high') || s.includes('critical')) return 'High';
  if (s.includes('low')) return 'Low';
  return 'Medium';
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function formatScopeAreaLabel(scopeArea?: string): string {
  if (!scopeArea) return 'Missing Scope';
  return scopeArea
    .split('_')
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ');
}

function toMultilineString(value: unknown, fallback = 'To be confirmed'): string {
  if (Array.isArray(value)) {
    const cleaned = value.map((v) => String(v ?? '').trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned.join('\n') : fallback;
  }
  const str = String(value ?? '').trim();
  return str || fallback;
}

/**
 * Normalizes the exact FastAPI /analyze JSON contract (and slight variations)
 * so the frontend stays crash-proof against live backend responses.
 */
export function normalizeBackendPayload(raw: Record<string, unknown>, originalText: string): AnalysisResult {
  const triage = (raw.triage && typeof raw.triage === 'object' ? raw.triage : raw) as Record<string, unknown>;

  const confirmed: ConfirmedItem[] = asArray(triage.confirmed).map((item, idx) => {
    const o = typeof item === 'object' && item !== null ? (item as Record<string, unknown>) : { statement: String(item) };
    return {
      id: String(o.id ?? `conf-api-${idx}`),
      label: String(o.category ?? o.label ?? o.scope_area ?? o.field ?? 'Confirmed'),
      detail: String(o.statement ?? o.detail ?? o.text ?? o.value ?? o.item ?? o.quote ?? ''),
      quote: String(o.quote ?? o.evidence ?? o.exact_quote ?? o.source_quote ?? ''),
    };
  });

  const unclear: UnclearItem[] = asArray(triage.unclear).map((item, idx) => {
    const o = typeof item === 'object' && item !== null ? (item as Record<string, unknown>) : { term: String(item) };
    const term = o.term ? String(o.term) : undefined;
    return {
      id: String(o.id ?? `unc-api-${idx}`),
      label: String(o.label ?? (term ? `Vague term: "${term}"` : 'Unclear')),
      term,
      quote: String(o.quote ?? o.exact_quote ?? o.term ?? o.text ?? ''),
      reason: String(o.reason ?? o.why ?? o.explanation ?? 'Ambiguous wording requires client clarification.'),
      question: o.question ? String(o.question) : undefined,
    };
  });

  const rawAssumptions = raw.assumption_ledger ?? raw.assumptionLedger ?? raw.assumptions ?? raw.ledger;
  const assumptions: AssumptionItem[] = asArray(rawAssumptions).map((item, idx) => {
    const o = (item ?? {}) as Record<string, unknown>;
    const scopeArea = o.scope_area ? String(o.scope_area) : undefined;
    return {
      id: String(o.id ?? `asm-api-${idx}`),
      assumption: String(o.assumption ?? o.blocked_assumption ?? o.blockedAssumption ?? o.text ?? ''),
      risk: normalizeRisk(o.risk ?? o.risk_level ?? o.severity ?? 'Medium'),
      reason: o.reason ? String(o.reason) : undefined,
      question: String(o.question ?? o.clarifying_question ?? o.clarifyingQuestion ?? 'Can you clarify this requirement?'),
      area: o.area ? String(o.area) : formatScopeAreaLabel(scopeArea),
      scopeArea,
      source: o.source ? String(o.source) : undefined,
      challenged: Boolean(o.challenged),
    };
  });

  // Lookup risk by scope_area so missing items inherit accurate High/Medium risk from the ledger
  const riskByScopeArea = new Map<string, RiskLevel>();
  assumptions.forEach((a) => {
    if (a.scopeArea) riskByScopeArea.set(a.scopeArea.toLowerCase(), a.risk);
  });

  const missing: MissingItem[] = asArray(triage.missing).map((item, idx) => {
    if (typeof item === 'string') {
      return {
        id: `miss-api-${idx}`,
        area: item,
        description: 'Not addressed in the client request.',
        risk: 'High' as RiskLevel,
        source: 'checklist' as const,
      };
    }
    const o = (item ?? {}) as Record<string, unknown>;
    const scopeArea = o.scope_area ? String(o.scope_area) : undefined;
    const inferredRisk = scopeArea ? riskByScopeArea.get(scopeArea.toLowerCase()) : undefined;
    return {
      id: String(o.id ?? `miss-api-${idx}`),
      area: String(o.label ?? o.area ?? formatScopeAreaLabel(scopeArea)),
      scopeArea,
      description: String(o.reason ?? o.description ?? o.detail ?? 'Not addressed in the client request.'),
      risk: o.risk || o.priority ? normalizeRisk(o.risk ?? o.priority) : (inferredRisk ?? 'High'),
      source: o.source === 'challenged' ? 'challenged' : 'checklist',
    };
  });

  const rawBrief = (raw.draft_brief ?? raw.draftBrief ?? raw.brief ?? {}) as Record<string, unknown>;
  const rawDeliverables = rawBrief.deliverables ?? rawBrief.checklist ?? raw.deliverables;
  const deliverables: DeliverableItem[] = asArray(rawDeliverables).map((item, idx) => {
    if (typeof item === 'string') {
      const isTbc = /^to be confirmed$/i.test(item.trim()) || /to be confirmed|\btbc\b/i.test(item);
      return {
        id: `del-api-${idx}`,
        text: item,
        status: isTbc ? 'To be confirmed' : 'Confirmed',
        done: false,
      };
    }
    const o = (item ?? {}) as Record<string, unknown>;
    const statusRaw = String(o.status ?? '').toLowerCase();
    const status: DeliverableItem['status'] =
      statusRaw.includes('confirm') && !statusRaw.includes('to be') ? 'Confirmed' : 'To be confirmed';
    return {
      id: String(o.id ?? `del-api-${idx}`),
      text: String(o.text ?? o.item ?? o.label ?? o.name ?? 'Deliverable'),
      status,
      quote: o.quote ? String(o.quote) : undefined,
      done: Boolean(o.done ?? o.checked),
    };
  });

  // Match plain-string client_questions back to their assumption_ledger / unclear source for accurate priority + Challenge idempotency
  const assumptionByQuestion = new Map<string, AssumptionItem>();
  assumptions.forEach((a) => {
    assumptionByQuestion.set(a.question.trim().toLowerCase(), a);
  });
  const unclearByQuestion = new Map<string, UnclearItem>();
  unclear.forEach((u) => {
    if (u.question) unclearByQuestion.set(u.question.trim().toLowerCase(), u);
  });

  const rawQuestions =
    raw.client_questions ??
    raw.clientQuestions ??
    raw.questions ??
    raw.prioritised_questions ??
    raw.prioritized_questions;

  const questions: ClientQuestion[] = sortQuestionsByPriority(
    asArray(rawQuestions)
      .map((item, idx) => {
        if (typeof item === 'string') {
          const text = item.trim();
          const key = text.toLowerCase();
          const matchedAssumption = assumptionByQuestion.get(key);
          if (matchedAssumption) {
            return {
              id: `q-api-${idx}`,
              text,
              priority: matchedAssumption.risk,
              source: 'Ledger' as const,
              sourceAssumptionId: matchedAssumption.id,
            };
          }
          const matchedUnclear = unclearByQuestion.get(key);
          if (matchedUnclear) {
            return {
              id: `q-api-${idx}`,
              text,
              priority: 'Medium' as RiskLevel,
              source: 'Unclear' as const,
            };
          }
          return {
            id: `q-api-${idx}`,
            text,
            priority: 'Medium' as RiskLevel,
            source: 'Missing' as const,
          };
        }
        const o = (item ?? {}) as Record<string, unknown>;
        const src = String(o.source ?? 'Ledger');
        const mappedSource: ClientQuestion['source'] =
          src === 'Unclear' || src === 'Missing' || src === 'Challenged' || src === 'Custom' ? src : 'Ledger';
        return {
          id: String(o.id ?? `q-api-${idx}`),
          text: String(o.text ?? o.question ?? ''),
          priority: normalizeRisk(o.priority ?? o.risk ?? 'Medium'),
          source: mappedSource,
          sourceAssumptionId: o.source_assumption_id
            ? String(o.source_assumption_id)
            : o.sourceAssumptionId
              ? String(o.sourceAssumptionId)
              : undefined,
        };
      })
      .filter((q) => q.text.trim().length > 0)
  );

  const rawMeta = (raw.meta && typeof raw.meta === 'object' ? raw.meta : {}) as Record<string, unknown>;

  return {
    originalText: String(raw.original_text ?? raw.originalText ?? originalText),
    confirmed,
    unclear,
    missing,
    assumptions,
    brief: {
      summary: toMultilineString(
        rawBrief.project_summary ?? rawBrief.summary ?? rawBrief.projectSummary,
        confirmed.length > 0 ? confirmed.map((c) => c.detail).join(' • ') : 'To be confirmed'
      ),
      deliverables:
        deliverables.length > 0
          ? deliverables
          : [{ id: 'del-fallback-1', text: 'To be confirmed', status: 'To be confirmed', done: false }],
      constraintsAndDates: toMultilineString(
        rawBrief.constraints_and_dates ?? rawBrief.constraintsAndDates ?? rawBrief.constraints ?? rawBrief.dates
      ),
      contentOwnership: toMultilineString(rawBrief.content_ownership ?? rawBrief.contentOwnership),
      responsiveness: toMultilineString(rawBrief.responsiveness),
      revisions: toMultilineString(rawBrief.revisions),
      definitionOfDone: toMultilineString(rawBrief.definition_of_done ?? rawBrief.definitionOfDone ?? rawBrief.dod),
    },
    questions,
    meta: {
      mode: 'live',
      analyzedAt: new Date().toISOString(),
      fallbackUsed: Boolean(rawMeta.fallback_used),
      inputCharCount: typeof rawMeta.input_char_count === 'number' ? rawMeta.input_char_count : originalText.length,
      wasTruncated: Boolean(rawMeta.was_truncated),
      processingMs: typeof rawMeta.processing_ms === 'number' ? rawMeta.processing_ms : undefined,
    },
  };
}

export class AnalyzeApiError extends Error {
  public readonly status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'AnalyzeApiError';
    this.status = status;
  }
}

export async function analyzeClientRequest(
  rawText: string,
  options?: { forceDemo?: boolean }
): Promise<AnalysisResult> {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new AnalyzeApiError('Please paste a client request or choose a sample preset first.');
  }

  if (options?.forceDemo || !IS_LIVE_API_CONFIGURED) {
    await new Promise((resolve) => setTimeout(resolve, 420));
    return runDemoAnalysis(trimmed);
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch(`${API_BASE_URL}/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        raw_text: trimmed,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      let detail = `Backend returned HTTP ${response.status}.`;
      try {
        const errJson = await response.json();
        if (errJson?.error) {
          detail = typeof errJson.error === 'string' ? errJson.error : JSON.stringify(errJson.error);
        } else if (errJson?.detail) {
          detail = typeof errJson.detail === 'string' ? errJson.detail : JSON.stringify(errJson.detail);
        }
      } catch {
        // Ignore parse error
      }
      throw new AnalyzeApiError(detail, response.status);
    }

    const data = (await response.json()) as Record<string, unknown>;
    return normalizeBackendPayload(data, trimmed);
  } catch (err) {
    if (err instanceof AnalyzeApiError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new AnalyzeApiError('Request timed out after 30 seconds. Check that your FastAPI backend is responsive.');
    }
    throw new AnalyzeApiError(
      `Could not reach ${API_BASE_URL}/analyze. Verify the FastAPI server is running and CORS allows this origin.`
    );
  } finally {
    window.clearTimeout(timeout);
  }
}
