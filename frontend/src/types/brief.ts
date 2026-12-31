export type RiskLevel = 'High' | 'Medium' | 'Low';

export interface ConfirmedItem {
  id: string;
  label: string;
  detail: string;
  quote: string;
}

export interface UnclearItem {
  id: string;
  label: string;
  term?: string;
  quote: string;
  reason: string;
  question?: string;
}

export interface MissingItem {
  id: string;
  area: string;
  scopeArea?: string;
  description: string;
  risk: RiskLevel;
  source: 'checklist' | 'challenged';
  challengedAssumptionId?: string;
}

export interface AssumptionItem {
  id: string;
  assumption: string;
  risk: RiskLevel;
  reason?: string;
  question: string;
  area?: string;
  scopeArea?: string;
  source?: string;
  challenged?: boolean;
}

export interface DeliverableItem {
  id: string;
  text: string;
  status: 'Confirmed' | 'To be confirmed';
  quote?: string;
  done: boolean;
}

export interface ClientQuestion {
  id: string;
  text: string;
  priority: RiskLevel;
  source: 'Ledger' | 'Unclear' | 'Missing' | 'Challenged' | 'Custom';
  sourceAssumptionId?: string;
  newlyInjected?: boolean;
}

export interface DraftBrief {
  summary: string;
  deliverables: DeliverableItem[];
  constraintsAndDates: string;
  contentOwnership: string;
  responsiveness: string;
  revisions: string;
  definitionOfDone: string;
}

export interface AnalysisMeta {
  mode: 'live' | 'demo';
  analyzedAt: string;
  note?: string;
  fallbackUsed?: boolean;
  inputCharCount?: number;
  wasTruncated?: boolean;
  processingMs?: number;
}

export interface AnalysisResult {
  originalText: string;
  confirmed: ConfirmedItem[];
  unclear: UnclearItem[];
  missing: MissingItem[];
  assumptions: AssumptionItem[];
  brief: DraftBrief;
  questions: ClientQuestion[];
  meta: AnalysisMeta;
}

export interface SamplePreset {
  id: string;
  title: string;
  badge: string;
  description: string;
  text: string;
}

export interface HighlightedQuote {
  text: string;
  type: 'confirmed' | 'unclear';
  label: string;
}
