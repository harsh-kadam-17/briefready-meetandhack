import type {
  AnalysisResult,
  AssumptionItem,
  ClientQuestion,
  ConfirmedItem,
  DeliverableItem,
  MissingItem,
  UnclearItem,
} from '../types/brief';
import { sortQuestionsByPriority } from './format';

/** Ensures a quote strictly exists verbatim in the original text (case-insensitive check). */
function verifyQuote(originalText: string, candidate: string): string | null {
  const idx = originalText.toLowerCase().indexOf(candidate.toLowerCase());
  if (idx === -1) return null;
  return originalText.slice(idx, idx + candidate.length);
}

/**
 * Exact FastAPI JSON fixture supplied by backend (Harsh Kadam) for:
 * "Build a modern website quickly."
 */
export const PS_EXAMPLE_BACKEND_JSON = {
  confirmed: [],
  unclear: [
    {
      id: 'unc-8b8bdd1a',
      term: 'modern',
      quote: 'Build a modern website quickly.',
      reason: "'Modern' is subjective and means different things across industries and brands.",
      question: "Could you share 2-3 reference websites whose visual style feels 'modern' to you?",
    },
    {
      id: 'unc-1d390055',
      term: 'quickly',
      quote: 'Build a modern website quickly.',
      reason: "'Quickly' expresses urgency without defining a target launch date or review turnaround.",
      question: 'What exact date would you like to launch, and how quickly can your team review drafts?',
    },
  ],
  missing: [
    {
      id: 'miss-46030320',
      scope_area: 'page_count',
      label: 'Page Count & Site Structure',
      reason: 'The request does not specify the number of pages or screens, which directly drives design and build effort.',
    },
    {
      id: 'miss-1042e7e1',
      scope_area: 'core_features',
      label: 'Core Features & Functionality',
      reason: 'Specific interactive features, integrations, or workflows were not explicitly confirmed.',
    },
    {
      id: 'miss-96677da0',
      scope_area: 'content_ownership',
      label: 'Content & Asset Ownership',
      reason: 'It is not specified who is responsible for writing copy and supplying brand assets or imagery.',
    },
    {
      id: 'miss-8324f1b8',
      scope_area: 'target_deadline',
      label: 'Target Launch Deadline',
      reason: 'No firm launch date or milestone schedule was stated in the client request.',
    },
    {
      id: 'miss-19cb2ecb',
      scope_area: 'responsiveness',
      label: 'Device & Responsive Support',
      reason: 'Supported devices, breakpoints, and browser compatibility requirements were not explicitly confirmed.',
    },
    {
      id: 'miss-8b541d7e',
      scope_area: 'revisions',
      label: 'Revision Rounds & Feedback',
      reason: 'The number of included revision cycles and approval process were not stated.',
    },
    {
      id: 'miss-0fe40e3d',
      scope_area: 'definition_of_done',
      label: 'Definition of Done & Handoff',
      reason: 'Final acceptance criteria, deployment ownership, and post-launch support expectations were not specified.',
    },
  ],
  assumption_ledger: [
    {
      id: 'asm-7dbbf707',
      assumption: 'Assumed 5-page standard website',
      risk: 'High' as const,
      reason: 'The request does not specify the number of pages or screens, which directly drives design and build effort.',
      question: 'Could you share how many pages or screens you need and what each page should cover?',
      scope_area: 'page_count',
      source: 'rule',
    },
    {
      id: 'asm-7579ab16',
      assumption: 'Assumed static pages + basic contact form',
      risk: 'High' as const,
      reason: 'Specific interactive features, integrations, or workflows were not explicitly confirmed.',
      question: 'Which specific features or integrations (for example, forms, CMS, booking, login, or payments) are required for launch?',
      scope_area: 'core_features',
      source: 'rule',
    },
    {
      id: 'asm-f9c19e0a',
      assumption: 'Client provides all copy, logo, and images',
      risk: 'High' as const,
      reason: 'It is not specified who is responsible for writing copy and supplying brand assets or imagery.',
      question: 'Will your team provide all final copy, logos, and images, or would you like content creation included?',
      scope_area: 'content_ownership',
      source: 'rule',
    },
    {
      id: 'asm-343aea67',
      assumption: 'ASAP/Urgent interpreted as 2 weeks from kickoff',
      risk: 'High' as const,
      reason: 'No firm launch date or milestone schedule was stated in the client request.',
      question: 'Do you have a specific target launch date or upcoming event we should plan toward?',
      scope_area: 'target_deadline',
      source: 'rule',
    },
    {
      id: 'asm-b65b1627',
      assumption: 'Responsive desktop/tablet/mobile included',
      risk: 'Medium' as const,
      reason: 'Supported devices, breakpoints, and browser compatibility requirements were not explicitly confirmed.',
      question: 'Which devices and screen sizes (desktop, tablet, mobile) are highest priority for testing and sign-off?',
      scope_area: 'responsiveness',
      source: 'rule',
    },
    {
      id: 'asm-2a3b68cc',
      assumption: 'One consolidated round of revisions included',
      risk: 'Medium' as const,
      reason: 'The number of included revision cycles and approval process were not stated.',
      question: 'How many rounds of revisions do you anticipate, and who will provide consolidated feedback?',
      scope_area: 'revisions',
      source: 'rule',
    },
    {
      id: 'asm-f72a128d',
      assumption: 'Complete on live deployment, no ongoing maintenance',
      risk: 'Medium' as const,
      reason: 'Final acceptance criteria, deployment ownership, and post-launch support expectations were not specified.',
      question: 'What does final completion look like for you (live deployment, staging sign-off, or source handoff), and do you need ongoing maintenance?',
      scope_area: 'definition_of_done',
      source: 'rule',
    },
  ],
  client_questions: [
    'Could you share how many pages or screens you need and what each page should cover?',
    'Which specific features or integrations (for example, forms, CMS, booking, login, or payments) are required for launch?',
    'Will your team provide all final copy, logos, and images, or would you like content creation included?',
    'Do you have a specific target launch date or upcoming event we should plan toward?',
    'Which devices and screen sizes (desktop, tablet, mobile) are highest priority for testing and sign-off?',
    'How many rounds of revisions do you anticipate, and who will provide consolidated feedback?',
    'What does final completion look like for you (live deployment, staging sign-off, or source handoff), and do you need ongoing maintenance?',
    "Could you share 2-3 reference websites whose visual style feels 'modern' to you?",
    'What exact date would you like to launch, and how quickly can your team review drafts?',
  ],
  draft_brief: {
    project_summary: 'To be confirmed',
    deliverables: ['To be confirmed'],
    constraints_and_dates: ['To be confirmed'],
    content_ownership: 'To be confirmed',
    responsiveness: 'To be confirmed',
    revisions: 'To be confirmed',
    definition_of_done: 'To be confirmed',
  },
  meta: {
    fallback_used: true,
    input_char_count: 31,
    was_truncated: false,
    processing_ms: 4,
  },
};

const VAGUE_LEXICON: Array<{ word: string; label: string; reason: string; question: string }> = [
  {
    word: 'modern',
    label: 'Vague term: "modern"',
    reason: "'Modern' is subjective and means different things across industries and brands.",
    question: "Could you share 2-3 reference websites whose visual style feels 'modern' to you?",
  },
  {
    word: 'quickly',
    label: 'Vague term: "quickly"',
    reason: "'Quickly' expresses urgency without defining a target launch date or review turnaround.",
    question: 'What exact date would you like to launch, and how quickly can your team review drafts?',
  },
  {
    word: 'asap',
    label: 'Vague term: "asap"',
    reason: '"ASAP" does not specify a calendar date or working-day expectation.',
    question: 'By which specific date do you need the site live?',
  },
  {
    word: 'simple',
    label: 'Vague term: "simple"',
    reason: '"Simple" means different things—static page, CMS, or multi-section layout.',
    question: 'Which exact sections or features are required for version 1?',
  },
  {
    word: 'clean',
    label: 'Vague term: "clean"',
    reason: '"Clean" is subjective without layout preferences, typography, or brand kit.',
    question: 'Can you share existing brand guidelines or examples of layouts you like?',
  },
  {
    word: 'trustworthy',
    label: 'Vague term: "trustworthy"',
    reason: 'Trust signals (testimonials, case studies, certifications) are unstated.',
    question: 'Which trust elements (testimonials, logos, certifications) should appear?',
  },
  {
    word: 'fast',
    label: 'Vague term: "fast"',
    reason: 'No measurable speed target (e.g., Core Web Vitals or Lighthouse score).',
    question: 'Do you have a specific page-speed target (e.g., Lighthouse ≥ 90)?',
  },
  {
    word: 'budget is tight',
    label: 'Budget unquantified',
    reason: 'No numeric budget cap or currency is given to scope deliverables.',
    question: 'What is your maximum approved budget range for this project?',
  },
  {
    word: 'mobile friendly',
    label: 'Device matrix unclear',
    reason: 'Breakpoints, tablet support, and minimum browser versions are not defined.',
    question: 'Which devices and browsers must be tested and supported at launch?',
  },
  {
    word: 'sort photos later',
    label: 'Asset delivery open-ended',
    reason: 'Photo ownership and handoff deadline are deferred without a cutoff date.',
    question: 'Who will provide final photos, and by what date will they be delivered?',
  },
  {
    word: 'maybe',
    label: 'Tentative requirement',
    reason: 'Optional wording leaves scope undecided for quoting and development.',
    question: 'Should optional items marked "maybe" be included in v1 or Phase 2?',
  },
];

export function runDemoAnalysis(rawInput: string): AnalysisResult {
  const originalText = rawInput.trim();
  const lower = originalText.toLowerCase();
  const analyzedAt = new Date().toISOString();

  // 1) Exact match for PS Example using the real backend JSON payload!
  if (lower.replace(/[.!?'""“”]/g, '').trim() === 'build a modern website quickly') {
    const p = PS_EXAMPLE_BACKEND_JSON;
    const riskByScope = new Map<string, 'High' | 'Medium' | 'Low'>();
    p.assumption_ledger.forEach((a) => riskByScope.set(a.scope_area, a.risk));

    const assumptionByQ = new Map(
      p.assumption_ledger.map((a) => [a.question.trim().toLowerCase(), a])
    );

    return {
      originalText,
      confirmed: [],
      unclear: p.unclear.map((u) => ({
        id: u.id,
        label: `Vague term: "${u.term}"`,
        term: u.term,
        quote: verifyQuote(originalText, u.term) ?? u.quote,
        reason: u.reason,
        question: u.question,
      })),
      missing: p.missing.map((m) => ({
        id: m.id,
        area: m.label,
        scopeArea: m.scope_area,
        description: m.reason,
        risk: riskByScope.get(m.scope_area) ?? 'High',
        source: 'checklist' as const,
      })),
      assumptions: p.assumption_ledger.map((a) => ({
        id: a.id,
        assumption: a.assumption,
        risk: a.risk,
        reason: a.reason,
        question: a.question,
        scopeArea: a.scope_area,
        area: a.scope_area
          .split('_')
          .map((w) => w[0].toUpperCase() + w.slice(1))
          .join(' '),
        source: a.source,
      })),
      brief: {
        summary: p.draft_brief.project_summary,
        deliverables: p.draft_brief.deliverables.map((text, idx) => ({
          id: `del-ps-${idx}`,
          text,
          status: 'To be confirmed',
          done: false,
        })),
        constraintsAndDates: p.draft_brief.constraints_and_dates.join('\n'),
        contentOwnership: p.draft_brief.content_ownership,
        responsiveness: p.draft_brief.responsiveness,
        revisions: p.draft_brief.revisions,
        definitionOfDone: p.draft_brief.definition_of_done,
      },
      questions: sortQuestionsByPriority(
        p.client_questions.map((text, idx) => {
          const matched = assumptionByQ.get(text.trim().toLowerCase());
          if (matched) {
            return {
              id: `q-ps-${idx}`,
              text,
              priority: matched.risk,
              source: 'Ledger' as const,
              sourceAssumptionId: matched.id,
            };
          }
          return {
            id: `q-ps-${idx}`,
            text,
            priority: 'Medium' as const,
            source: 'Unclear' as const,
          };
        })
      ),
      meta: {
        mode: 'demo',
        analyzedAt,
        note: 'Loaded exact backend JSON contract (PS Example).',
        fallbackUsed: p.meta.fallback_used,
        inputCharCount: p.meta.input_char_count,
        wasTruncated: p.meta.was_truncated,
        processingMs: p.meta.processing_ms,
      },
    };
  }

  // 2) Preset 2: Messy WhatsApp Chat
  if (lower.includes('landing page for our cafe') && lower.includes('sort photos later')) {
    return {
      originalText,
      confirmed: [
        {
          id: 'conf-wa-1',
          label: 'Deliverable',
          detail: 'Landing page for a cafe',
          quote: verifyQuote(originalText, 'landing page for our cafe') ?? 'landing page for our cafe',
        },
        {
          id: 'conf-wa-2',
          label: 'Feature (stated)',
          detail: 'Contact form mentioned alongside menu section',
          quote: verifyQuote(originalText, 'contact form') ?? 'contact form',
        },
      ],
      unclear: [
        {
          id: 'unc-wa-1',
          label: 'Vague term: "asap"',
          term: 'asap',
          quote: verifyQuote(originalText, 'asap') ?? 'asap',
          reason: '"asap" has no calendar launch date or kickoff window.',
        },
        {
          id: 'unc-wa-2',
          label: 'Vague term: "clean and modern"',
          term: 'clean and modern',
          quote: verifyQuote(originalText, 'clean and modern') ?? 'clean and modern',
          reason: 'Subjective styling words with no brand colors, fonts, or references.',
        },
        {
          id: 'unc-wa-3',
          label: 'Optional scope',
          quote: verifyQuote(originalText, 'maybe a menu section') ?? 'maybe a menu section',
          reason: '"maybe" leaves the menu section undecided for effort estimation.',
        },
        {
          id: 'unc-wa-4',
          label: 'Budget',
          quote: verifyQuote(originalText, 'budget is tight') ?? 'budget is tight',
          reason: 'No numeric budget cap or range is specified.',
        },
        {
          id: 'unc-wa-5',
          label: 'Media handoff',
          quote: verifyQuote(originalText, "we'll sort photos later") ?? "we'll sort photos later",
          reason: 'No owner or cutoff deadline for cafe photography.',
        },
      ],
      missing: [
        {
          id: 'miss-wa-1',
          area: 'Content & Menu Ownership',
          scopeArea: 'content_ownership',
          description: 'Unclear who writes cafe copy and supplies final menu items/prices.',
          risk: 'High',
          source: 'checklist',
        },
        {
          id: 'miss-wa-2',
          area: 'Form Destination & Integrations',
          scopeArea: 'core_features',
          description: 'Does not specify where contact form submissions go (email, WhatsApp, Sheet).',
          risk: 'Medium',
          source: 'checklist',
        },
        {
          id: 'miss-wa-3',
          area: 'Revision Rounds & Feedback',
          scopeArea: 'revisions',
          description: 'No mention of included revisions or approval owner.',
          risk: 'Medium',
          source: 'checklist',
        },
        {
          id: 'miss-wa-4',
          area: 'Definition of Done & Handoff',
          scopeArea: 'definition_of_done',
          description: 'No acceptance criteria, domain/hosting owner, or launch sign-off.',
          risk: 'Medium',
          source: 'checklist',
        },
      ],
      assumptions: [
        {
          id: 'asmp-wa-1',
          assumption: 'Single-page scroll site',
          risk: 'High',
          question: 'Should the menu live on the same landing page or as a separate page?',
          area: 'Page Count',
          scopeArea: 'page_count',
        },
        {
          id: 'asmp-wa-2',
          assumption: 'ASAP interpreted as 1 week turnaround',
          risk: 'High',
          question: 'What is your exact target launch date for the cafe page?',
          area: 'Target Deadline',
          scopeArea: 'target_deadline',
        },
        {
          id: 'asmp-wa-3',
          assumption: 'Stock photos until client sends finals',
          risk: 'High',
          question: 'Are you providing final cafe photos before launch, or should placeholders be licensed?',
          area: 'Content Ownership',
          scopeArea: 'content_ownership',
        },
        {
          id: 'asmp-wa-4',
          assumption: 'One consolidated round of revisions included',
          risk: 'Medium',
          question: 'How many revision rounds should be included within the budget?',
          area: 'Revisions',
          scopeArea: 'revisions',
        },
      ],
      brief: {
        summary: 'Landing page for a cafe with a contact form. Menu section, photo ownership, styling, budget, and launch date remain To be confirmed.',
        deliverables: [
          {
            id: 'del-wa-1',
            text: 'Cafe landing page',
            status: 'Confirmed',
            quote: verifyQuote(originalText, 'landing page for our cafe') ?? 'landing page for our cafe',
            done: false,
          },
          {
            id: 'del-wa-2',
            text: 'Contact form',
            status: 'Confirmed',
            quote: verifyQuote(originalText, 'contact form') ?? 'contact form',
            done: false,
          },
          {
            id: 'del-wa-3',
            text: 'Menu section (client wrote "maybe")',
            status: 'To be confirmed',
            done: false,
          },
        ],
        constraintsAndDates: 'Target Launch: To be confirmed (Client said: "asap")\nBudget: To be confirmed (Client said: "budget is tight")',
        contentOwnership: 'To be confirmed (Client said: "we\'ll sort photos later")',
        responsiveness: 'Mobile friendly requested — exact device/browser matrix To be confirmed',
        revisions: 'To be confirmed',
        definitionOfDone: 'To be confirmed',
      },
      questions: sortQuestionsByPriority([
        { id: 'q-wa-1', text: 'What is your exact target launch date and maximum budget range?', priority: 'High', source: 'Unclear' },
        { id: 'q-wa-2', text: 'Is the menu section confirmed for v1, and will you supply final copy & prices?', priority: 'High', source: 'Unclear' },
        { id: 'q-wa-3', text: 'Are you providing final cafe photos before launch, or should placeholders be licensed?', priority: 'High', source: 'Ledger', sourceAssumptionId: 'asmp-wa-3' },
        { id: 'q-wa-4', text: 'Which email address or tool should receive contact form submissions?', priority: 'Medium', source: 'Missing' },
        { id: 'q-wa-5', text: 'How many revision rounds should be included within the budget?', priority: 'Medium', source: 'Ledger', sourceAssumptionId: 'asmp-wa-4' },
      ]),
      meta: {
        mode: 'demo',
        analyzedAt,
        note: 'Using local rule engine (WhatsApp Chat preset).',
      },
    };
  }

  // 3) Preset 3: Detailed Client Email
  if (lower.includes('verde studio') && lower.includes('october 15, 2026')) {
    return {
      originalText,
      confirmed: [
        {
          id: 'conf-em-1',
          label: 'Page Count & Map',
          detail: '4-page marketing website: Home, About, Services, Contact',
          quote:
            verifyQuote(originalText, '4-page marketing website (Home, About, Services, Contact)') ??
            '4-page marketing website',
        },
        {
          id: 'conf-em-2',
          label: 'Target Deadline',
          detail: 'Delivery requested before October 15, 2026',
          quote: verifyQuote(originalText, 'before October 15, 2026') ?? 'October 15, 2026',
        },
        {
          id: 'conf-em-3',
          label: 'Inquiry Form Routing',
          detail: 'Contact page form sends submissions to hello@verdestudio.example',
          quote:
            verifyQuote(originalText, 'inquiry form that sends submissions to hello@verdestudio.example') ??
            'hello@verdestudio.example',
        },
        {
          id: 'conf-em-4',
          label: 'Budget Cap',
          detail: 'Fixed ceiling of $4,500',
          quote: verifyQuote(originalText, 'Budget is capped at $4,500') ?? '$4,500',
        },
      ],
      unclear: [
        {
          id: 'unc-em-1',
          label: 'Design Direction',
          quote: verifyQuote(originalText, 'clean and trustworthy') ?? 'clean and trustworthy',
          reason: 'Subjective brand tone without logo, color palette, or reference sites.',
        },
        {
          id: 'unc-em-2',
          label: 'Speed Target',
          quote: verifyQuote(originalText, 'fast page load times') ?? 'fast page load times',
          reason: 'No measurable benchmark (e.g., LCP under 2.5s or Lighthouse score).',
        },
      ],
      missing: [
        {
          id: 'miss-em-1',
          area: 'Content & Asset Ownership',
          scopeArea: 'content_ownership',
          description: 'No mention of who writes copy, provides team/service photos, or approves text.',
          risk: 'High',
          source: 'checklist',
        },
        {
          id: 'miss-em-2',
          area: 'CMS / Self-Editing Needs',
          scopeArea: 'core_features',
          description: 'Unclear if Verde Studio needs to edit Services or copy after launch.',
          risk: 'Medium',
          source: 'checklist',
        },
        {
          id: 'miss-em-3',
          area: 'Definition of Done & Handoff',
          scopeArea: 'definition_of_done',
          description: 'Launch checklist, QA devices, and final sign-off owner are not specified.',
          risk: 'Medium',
          source: 'checklist',
        },
      ],
      assumptions: [
        {
          id: 'asmp-em-1',
          assumption: 'Client supplies all copy & images',
          risk: 'High',
          question: 'Who is responsible for writing page copy and delivering images before build?',
          area: 'Content Ownership',
          scopeArea: 'content_ownership',
        },
        {
          id: 'asmp-em-2',
          assumption: 'Static site (no CMS included)',
          risk: 'High',
          question: 'Do you need a CMS to edit content yourselves after launch?',
          area: 'Core Features',
          scopeArea: 'core_features',
        },
        {
          id: 'asmp-em-3',
          assumption: 'Responsive desktop/tablet/mobile included',
          risk: 'Medium',
          question: 'Which devices and browsers are required for final QA sign-off?',
          area: 'Responsiveness',
          scopeArea: 'responsiveness',
        },
        {
          id: 'asmp-em-4',
          assumption: 'Two revision rounds included',
          risk: 'Medium',
          question: 'How many design and content revision rounds are expected within $4,500?',
          area: 'Revisions',
          scopeArea: 'revisions',
        },
      ],
      brief: {
        summary: '4-page marketing website (Home, About, Services, Contact) for Verde Studio with an inquiry form routed to hello@verdestudio.example.',
        deliverables: [
          {
            id: 'del-em-1',
            text: 'Home, About, Services & Contact pages (4 pages)',
            status: 'Confirmed',
            quote: verifyQuote(originalText, '4-page marketing website (Home, About, Services, Contact)') ?? '4-page marketing website',
            done: false,
          },
          {
            id: 'del-em-2',
            text: 'Inquiry form routed to hello@verdestudio.example',
            status: 'Confirmed',
            quote: verifyQuote(originalText, 'inquiry form that sends submissions to hello@verdestudio.example') ?? 'hello@verdestudio.example',
            done: false,
          },
          {
            id: 'del-em-3',
            text: 'CMS editing capability',
            status: 'To be confirmed',
            done: false,
          },
        ],
        constraintsAndDates: 'Deadline: Before October 15, 2026 [Quote: "before October 15, 2026"]\nBudget Cap: $4,500 [Quote: "Budget is capped at $4,500"]',
        contentOwnership: 'To be confirmed',
        responsiveness: 'To be confirmed',
        revisions: 'To be confirmed',
        definitionOfDone: 'To be confirmed — please confirm launch requirements and sign-off owner.',
      },
      questions: sortQuestionsByPriority([
        { id: 'q-em-1', text: 'Who is responsible for writing page copy and delivering images before build?', priority: 'High', source: 'Ledger', sourceAssumptionId: 'asmp-em-1' },
        { id: 'q-em-2', text: 'Do you need a CMS to edit content yourselves after launch?', priority: 'High', source: 'Ledger', sourceAssumptionId: 'asmp-em-2' },
        { id: 'q-em-3', text: 'Can you share brand guidelines or 2 reference sites that feel "clean and trustworthy"?', priority: 'Medium', source: 'Unclear' },
        { id: 'q-em-4', text: 'What target metric defines "fast page load times" (e.g., Lighthouse ≥ 90)?', priority: 'Medium', source: 'Unclear' },
        { id: 'q-em-5', text: 'How many design and content revision rounds are expected within $4,500?', priority: 'Medium', source: 'Ledger', sourceAssumptionId: 'asmp-em-4' },
      ]),
      meta: {
        mode: 'demo',
        analyzedAt,
        note: 'Using local rule engine (Detailed Client Email preset).',
      },
    };
  }

  // 4) Generic deterministic rule-based analyzer for custom pasted requests
  const confirmed: ConfirmedItem[] = [];
  const unclear: UnclearItem[] = [];
  const missing: MissingItem[] = [];
  const assumptions: AssumptionItem[] = [];
  const deliverables: DeliverableItem[] = [];
  const questions: ClientQuestion[] = [];

  const pageMatch = originalText.match(/(\d+)\s*[- ]?page[s]?\s*(?:[a-z]+)?\s*(?:website|site|app)?/i);
  if (pageMatch) {
    confirmed.push({
      id: 'conf-gen-pages',
      label: 'Page Count',
      detail: `${pageMatch[1]} pages requested`,
      quote: pageMatch[0],
    });
    deliverables.push({
      id: 'del-gen-pages',
      text: pageMatch[0],
      status: 'Confirmed',
      quote: pageMatch[0],
      done: false,
    });
  }

  const budgetMatch = originalText.match(/(?:\$|₹|€|£)\s?\d[\d,]*(?:\.\d{1,2})?/);
  if (budgetMatch) {
    confirmed.push({
      id: 'conf-gen-budget',
      label: 'Budget',
      detail: `Explicit budget mentioned: ${budgetMatch[0]}`,
      quote: budgetMatch[0],
    });
  }

  const dateMatch = originalText.match(
    /(?:before|by|on|deadline[: ]+)\s*(?:[A-Z][a-z]+\s+\d{1,2}(?:,\s*\d{4})?|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?|\d{4}-\d{2}-\d{2})/i
  );
  if (dateMatch) {
    confirmed.push({
      id: 'conf-gen-date',
      label: 'Target Date',
      detail: `Explicit timeline referenced: ${dateMatch[0]}`,
      quote: dateMatch[0],
    });
  }

  VAGUE_LEXICON.forEach((entry, index) => {
    const found = verifyQuote(originalText, entry.word);
    if (found) {
      unclear.push({
        id: `unc-gen-${index}`,
        label: entry.label,
        term: entry.word,
        quote: found,
        reason: entry.reason,
        question: entry.question,
      });
      questions.push({
        id: `q-gen-unc-${index}`,
        text: entry.question,
        priority: entry.word === 'quickly' || entry.word === 'asap' ? 'High' : 'Medium',
        source: 'Unclear',
      });
    }
  });

  if (!pageMatch) {
    missing.push({
      id: 'miss-gen-pages',
      area: 'Page Count & Site Structure',
      scopeArea: 'page_count',
      description: 'The request does not specify the number of pages or screens.',
      risk: 'High',
      source: 'checklist',
    });
    assumptions.push({
      id: 'asmp-gen-pages',
      assumption: 'Assumed 5-page standard website',
      risk: 'High',
      question: 'Could you share how many pages or screens you need and what each page should cover?',
      area: 'Page Count',
      scopeArea: 'page_count',
    });
  }

  if (!/(copy|content|write|writer|photos|images|assets)/i.test(originalText)) {
    missing.push({
      id: 'miss-gen-content',
      area: 'Content & Asset Ownership',
      scopeArea: 'content_ownership',
      description: 'It is not specified who writes copy and supplies brand assets or imagery.',
      risk: 'High',
      source: 'checklist',
    });
    assumptions.push({
      id: 'asmp-gen-content',
      assumption: 'Client provides all copy, logo, and images',
      risk: 'High',
      question: 'Will your team provide all final copy, logos, and images, or would you like content creation included?',
      area: 'Content Ownership',
      scopeArea: 'content_ownership',
    });
  }

  if (!dateMatch) {
    missing.push({
      id: 'miss-gen-date',
      area: 'Target Launch Deadline',
      scopeArea: 'target_deadline',
      description: 'No firm launch date or milestone schedule was stated.',
      risk: 'High',
      source: 'checklist',
    });
    assumptions.push({
      id: 'asmp-gen-timeline',
      assumption: 'ASAP/Urgent interpreted as 2 weeks from kickoff',
      risk: 'High',
      question: 'Do you have a specific target launch date or upcoming event we should plan toward?',
      area: 'Target Deadline',
      scopeArea: 'target_deadline',
    });
  }

  if (!/(mobile|tablet|desktop|ios|android|responsive)/i.test(originalText)) {
    assumptions.push({
      id: 'asmp-gen-resp',
      assumption: 'Responsive desktop/tablet/mobile included',
      risk: 'Medium',
      question: 'Which devices and screen sizes (desktop, tablet, mobile) are highest priority for testing and sign-off?',
      area: 'Responsiveness',
      scopeArea: 'responsiveness',
    });
  }

  if (!/(revision|round|feedback|edits)/i.test(originalText)) {
    assumptions.push({
      id: 'asmp-gen-rev',
      assumption: 'One consolidated round of revisions included',
      risk: 'Medium',
      question: 'How many rounds of revisions do you anticipate, and who will provide consolidated feedback?',
      area: 'Revisions',
      scopeArea: 'revisions',
    });
  }

  assumptions.forEach((a) => {
    if (!questions.some((q) => q.text.toLowerCase() === a.question.toLowerCase())) {
      questions.push({
        id: `q-gen-${a.id}`,
        text: a.question,
        priority: a.risk,
        source: 'Ledger',
        sourceAssumptionId: a.id,
      });
    }
  });

  if (deliverables.length === 0) {
    deliverables.push({
      id: 'del-gen-tbc',
      text: 'To be confirmed',
      status: 'To be confirmed',
      done: false,
    });
  }

  const constraintsParts: string[] = [];
  if (dateMatch) constraintsParts.push(`Target Date: [Quote: "${dateMatch[0]}"]`);
  if (budgetMatch) constraintsParts.push(`Budget: [Quote: "${budgetMatch[0]}"]`);

  return {
    originalText,
    confirmed,
    unclear,
    missing,
    assumptions,
    brief: {
      summary: confirmed.length > 0 ? confirmed.map((c) => `${c.detail} [Quote: "${c.quote}"]`).join(' • ') : 'To be confirmed',
      deliverables,
      constraintsAndDates: constraintsParts.length > 0 ? constraintsParts.join('\n') : 'To be confirmed',
      contentOwnership: 'To be confirmed',
      responsiveness: 'To be confirmed',
      revisions: 'To be confirmed',
      definitionOfDone: 'To be confirmed',
    },
    questions: sortQuestionsByPriority(questions),
    meta: {
      mode: 'demo',
      analyzedAt,
      note: 'Analyzed locally via deterministic rule engine. Set VITE_API_URL for live FastAPI backend.',
    },
  };
}
