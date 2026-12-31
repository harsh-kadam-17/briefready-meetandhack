import type {
  AnalysisResult,
  ClientQuestion,
  DraftBrief,
  MissingItem,
  RiskLevel,
} from '../types/brief';

export const RISK_ORDER: Record<RiskLevel, number> = {
  High: 0,
  Medium: 1,
  Low: 2,
};

export function sortQuestionsByPriority(questions: ClientQuestion[]): ClientQuestion[] {
  return [...questions].sort((a, b) => RISK_ORDER[a.priority] - RISK_ORDER[b.priority]);
}

export function formatBriefText(brief: DraftBrief, originalText: string): string {
  const deliverablesLines = brief.deliverables.map((item) => {
    const tag = item.status === 'Confirmed' ? '[Confirmed]' : '[To be confirmed]';
    const check = item.done ? '[x]' : '[ ]';
    const quotePart = item.quote ? ` (Quote: "${item.quote}")` : '';
    return `${check} ${item.text} ${tag}${quotePart}`;
  });

  return [
    'BRIEFREADY — DRAFT PROJECT BRIEF',
    'Rule: Confirmed details only. Unresolved items are marked "To be confirmed".',
    '',
    '1. PROJECT SUMMARY',
    brief.summary.trim() || 'To be confirmed',
    '',
    '2. DELIVERABLES CHECKLIST',
    ...(deliverablesLines.length > 0 ? deliverablesLines : ['- To be confirmed']),
    '',
    '3. CONSTRAINTS / DATES',
    brief.constraintsAndDates.trim() || 'To be confirmed',
    '',
    '4. CONTENT OWNERSHIP',
    brief.contentOwnership.trim() || 'To be confirmed',
    '',
    '5. RESPONSIVENESS & DEVICES',
    brief.responsiveness.trim() || 'To be confirmed',
    '',
    '6. REVISIONS',
    brief.revisions.trim() || 'To be confirmed',
    '',
    '7. DEFINITION OF DONE',
    brief.definitionOfDone.trim() || 'To be confirmed',
    '',
    '---',
    `Original Client Request: "${originalText.trim()}"`,
  ].join('\n');
}

export function formatChecklistText(brief: DraftBrief): string {
  const lines = brief.deliverables.map((item) => {
    const status = item.status === 'Confirmed' ? 'Confirmed' : 'To be confirmed';
    const check = item.done ? '[x]' : '[ ]';
    return `${check} ${item.text} — ${status}`;
  });

  return [
    'BRIEFREADY — DELIVERABLES CHECKLIST',
    '',
    ...(lines.length > 0 ? lines : ['[ ] Scope & deliverables — To be confirmed']),
  ].join('\n');
}

export function formatQuestionsText(questions: ClientQuestion[]): string {
  const sorted = sortQuestionsByPriority(questions);
  if (sorted.length === 0) {
    return 'BRIEFREADY — CLIENT QUESTIONS\n\nNo open questions.';
  }

  const lines = sorted.map((q, idx) => `${idx + 1}. [${q.priority} Risk] ${q.text}`);

  return [
    'Hi there, thanks for sharing your request! Before we lock in the scope and quote, could you confirm a few quick details?',
    '',
    ...lines,
    '',
    'Once these are confirmed, we can turn this into a signed-off project brief.',
  ].join('\n');
}

export function formatMissingBadgeCount(missing: MissingItem[]): {
  high: number;
  medium: number;
  low: number;
} {
  return missing.reduce(
    (acc, item) => {
      if (item.risk === 'High') acc.high += 1;
      else if (item.risk === 'Medium') acc.medium += 1;
      else acc.low += 1;
      return acc;
    },
    { high: 0, medium: 0, low: 0 }
  );
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '0';
    textarea.setAttribute('readonly', '');
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function countActiveAssumptions(assumptions: AnalysisResult['assumptions']) {
  return assumptions.reduce(
    (acc, item) => {
      if (item.challenged) {
        acc.challenged += 1;
        return acc;
      }
      acc.total += 1;
      if (item.risk === 'High') acc.high += 1;
      else if (item.risk === 'Medium') acc.medium += 1;
      else acc.low += 1;
      return acc;
    },
    { total: 0, high: 0, medium: 0, low: 0, challenged: 0 }
  );
}
