import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CalendarPlus,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCheck2,
  Globe,
  ListChecks,
  MessageSquare,
  Printer,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { buildDisputeLetter, generateIcsCalendarFile } from '../ai/letterGenerator';
import { polishLetterWithByok } from '../ai/byokClient';
import {
  SUPPORTED_LANGUAGES,
  type AnalysisResult,
  type ByokConfig,
  type DocumentMetadata,
  type LanguageCode,
  type QAItem,
  type TranslatedBundle,
} from '../types/analysis';

type WorkbenchTab = 'summary' | 'flags' | 'actions' | 'letter';
const TAB_ORDER: WorkbenchTab[] = ['summary', 'flags', 'actions', 'letter'];

interface DefenseWorkbenchProps {
  analysis: AnalysisResult;
  activeFlagId: string | null;
  language: LanguageCode;
  translated: TranslatedBundle | null;
  isTranslating: boolean;
  byok: ByokConfig;
  qaHistory: QAItem[];
  isAsking: boolean;
  onSelectFlag: (flagId: string) => void;
  onToggleFlagInLetter: (flagId: string) => void;
  onToggleActionDone: (actionId: string) => void;
  onUpdateMetadata: (patch: Partial<DocumentMetadata>) => void;
  onAskQuestion: (question: string) => void;
  onNotify: (message: string) => void;
}

export function DefenseWorkbench({
  analysis,
  activeFlagId,
  language,
  translated,
  isTranslating,
  byok,
  qaHistory,
  isAsking,
  onSelectFlag,
  onToggleFlagInLetter,
  onToggleActionDone,
  onUpdateMetadata,
  onAskQuestion,
  onNotify,
}: DefenseWorkbenchProps) {
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('summary');
  const [copied, setCopied] = useState(false);
  const [customLetterOverride, setCustomLetterOverride] = useState<string | null>(null);
  const [isPolishing, setIsPolishing] = useState(false);
  const [questionInput, setQuestionInput] = useState('');
  const tabRefs = useRef<Partial<Record<WorkbenchTab, HTMLButtonElement | null>>>({});

  const langMeta = SUPPORTED_LANGUAGES.find((l) => l.code === language) ?? SUPPORTED_LANGUAGES[0];

  const generatedLetter = useMemo(
    () => buildDisputeLetter(analysis.domain, analysis.flags, analysis.metadata),
    [analysis.domain, analysis.flags, analysis.metadata]
  );

  const letterText = customLetterOverride ?? generatedLetter;

  const criticalCount = analysis.flags.filter((f) => f.severity === 'critical').length;
  const completedActions = analysis.actions.filter((a) => a.completed).length;

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, current: WorkbenchTab) => {
    const idx = TAB_ORDER.indexOf(current);
    const isRtl = langMeta.dir === 'rtl' && activeTab !== 'letter';
    let nextIdx: number | null = null;

    if (e.key === 'ArrowRight') {
      nextIdx = (idx + (isRtl ? TAB_ORDER.length - 1 : 1)) % TAB_ORDER.length;
    } else if (e.key === 'ArrowLeft') {
      nextIdx = (idx + (isRtl ? 1 : TAB_ORDER.length - 1)) % TAB_ORDER.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = TAB_ORDER.length - 1;
    }

    if (nextIdx !== null) {
      e.preventDefault();
      const nextTab = TAB_ORDER[nextIdx];
      setActiveTab(nextTab);
      tabRefs.current[nextTab]?.focus();
    }
  };

  const handleCopyLetter = async () => {
    await navigator.clipboard.writeText(letterText);
    setCopied(true);
    onNotify('Dispute letter copied to clipboard.');
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([letterText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ClearRights-Dispute-Letter-${analysis.metadata.accountOrCaseId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Dispute letter downloaded as .txt.');
  };

  const handleDownloadIcs = (title: string, detail: string, days: number) => {
    const ics = generateIcsCalendarFile(title, detail, days);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clearrights-deadline-${days}d.ics`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Calendar reminder downloaded (${days}-day window).`);
  };

  const handlePolishWithByok = async () => {
    if (!byok.enabled || !byok.apiKey.trim()) return;
    setIsPolishing(true);
    try {
      const polished = await polishLetterWithByok(byok, letterText);
      setCustomLetterOverride(polished);
      onNotify('Dispute letter refined with BYOK.');
    } finally {
      setIsPolishing(false);
    }
  };

  const handleAskSubmit = () => {
    if (!questionInput.trim() || isAsking) return;
    onAskQuestion(questionInput.trim());
    setQuestionInput('');
  };

  const handleQaKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    handleAskSubmit();
  };

  const displayHeadline = translated?.summaryHeadline ?? analysis.summaryHeadline;
  const displayBullets = translated?.summaryBullets ?? analysis.summaryBullets;

  const suggestedQuestions =
    analysis.domain === 'medical'
      ? [
          'Why is the anesthesiology bill disputable?',
          'Can they send this to collections in 14 days?',
          'How does Charity Care 501(r) work?',
        ]
      : analysis.domain === 'lease'
        ? [
            'Can my landlord change the locks in 3 days?',
            'Is a non-refundable security deposit legal?',
            'How much notice is required before entry?',
          ]
        : [
            'How do I keep Medicaid active during my appeal?',
            'What is wrong with the denial reason?',
            'When is my Fair Hearing deadline?',
          ];

  const tabs = [
    { id: 'summary' as const, label: 'Plain Summary', icon: FileCheck2 },
    { id: 'flags' as const, label: `Red Flags (${analysis.flags.length})`, icon: AlertOctagon },
    {
      id: 'actions' as const,
      label: `Action Plan (${completedActions}/${analysis.actions.length})`,
      icon: ListChecks,
    },
    { id: 'letter' as const, label: 'Dispute Letter', icon: Send },
  ];

  return (
    <section
      aria-label="Defense workbench"
      className="flex flex-col overflow-hidden rounded-[var(--radius-outer)] border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
    >
      {/* WAI-ARIA Keyboard Tab Bar */}
      <div
        role="tablist"
        aria-label="Analysis views"
        className="no-print flex flex-wrap border-b border-[var(--border-hairline)] px-3 pt-2"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[tab.id] = el;
              }}
              id={`tab-${tab.id}`}
              role="tab"
              type="button"
              tabIndex={selected ? 0 : -1}
              aria-selected={selected}
              aria-controls={`panel-${tab.id}`}
              data-testid={`tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, tab.id)}
              className={`-mb-px inline-flex h-10 items-center gap-1.5 border-b-2 px-3.5 text-xs font-semibold sm:h-9 ${
                selected
                  ? 'border-[var(--accent)] text-[var(--accent)]'
                  : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="tabular-nums">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Translation status bar when non-English */}
      {language !== 'en' && (
        <div
          dir={langMeta.dir}
          data-testid="translation-status-banner"
          className="no-print flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-5 py-2 text-xs text-[var(--ink-secondary)]"
        >
          <span className="inline-flex items-center gap-1.5">
            <Globe className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            {isTranslating ? (
              <span>Translating into {langMeta.nativeLabel} on-device...</span>
            ) : translated ? (
              <span>
                Showing <strong className="font-semibold text-[var(--ink-primary)]">{langMeta.nativeLabel}</strong>
                {langMeta.dir === 'rtl' ? ' (RTL)' : ''} ·{' '}
                <span className="type-code text-[11px]">{translated.modelId}</span>
              </span>
            ) : null}
          </span>
        </div>
      )}

      {/* Active Tab Panel */}
      <div
        id={`panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
        dir={activeTab === 'letter' ? 'ltr' : langMeta.dir}
        className="flex-1 overflow-y-auto px-5 py-6"
      >
        {/* ================= TAB 1: SUMMARY ================= */}
        {activeTab === 'summary' && (
          <div data-testid="summary-panel">
            {/* Unified Rule-Separated Metric Ledger (No nested stat boxes; clear primary/secondary hierarchy) */}
            <div className="grid grid-cols-2 gap-y-4 border-y border-[var(--border-hairline)] py-4 sm:grid-cols-4 sm:divide-x sm:divide-[var(--border-hairline)]">
              <div className="sm:pr-4">
                <div className="text-xs text-[var(--ink-secondary)]">
                  {analysis.domain === 'medical'
                    ? 'Disputable charges'
                    : analysis.domain === 'lease'
                      ? 'Unlawful clauses'
                      : 'Urgent window'}
                </div>
                <div
                  data-testid="headline-impact-metric"
                  className="mt-1 tabular-nums text-3xl font-bold leading-none tracking-tight text-[var(--critical-ink)]"
                >
                  {analysis.domain === 'medical'
                    ? `$${analysis.totalDisputableUsd.toLocaleString('en-US')}`
                    : analysis.domain === 'lease'
                      ? `${criticalCount} high-risk`
                      : analysis.urgentDeadlineDays
                        ? `${analysis.urgentDeadlineDays} days`
                        : `${criticalCount} critical`}
                </div>
              </div>

              <div className="sm:px-4">
                <div className="text-xs text-[var(--ink-secondary)]">Findings audited</div>
                <div className="mt-1.5 tabular-nums text-xl font-semibold leading-none tracking-tight text-[var(--ink-primary)]">
                  {analysis.flags.length}
                </div>
              </div>

              <div className="sm:px-4">
                <div className="text-xs text-[var(--ink-secondary)]">Reading level</div>
                <div className="mt-1.5 tabular-nums text-xl font-semibold leading-none tracking-tight text-[var(--accent)]">
                  G{Math.round(analysis.originalReadingGrade)} → G
                  {Math.round(analysis.plainReadingGrade)}
                </div>
              </div>

              <div className="sm:pl-4">
                <div className="text-xs text-[var(--ink-secondary)]">Domain match</div>
                <div className="mt-1.5 tabular-nums text-xl font-semibold leading-none tracking-tight text-[var(--ink-primary)]">
                  {Math.round(analysis.domainConfidence * 100)}%
                </div>
              </div>
            </div>

            {/* Plain-Language Brief — Hairline-divided rows, zero nested cards */}
            <div className="mt-6">
              <h3 className="text-xl font-semibold leading-snug tracking-tight text-[var(--ink-primary)]">
                {displayHeadline}
              </h3>

              <ol className="mt-4 divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]">
                {displayBullets.map((bullet, idx) => (
                  <li
                    key={idx}
                    className="flex gap-3 py-3.5 text-sm leading-relaxed text-[var(--ink-primary)]"
                  >
                    <span className="mt-0.5 tabular-nums text-xs font-semibold text-[var(--accent)]">
                      {idx + 1}.
                    </span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setActiveTab('flags')}
                className="btn-tactile btn-primary-hover inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-control)] bg-[var(--accent)] px-4 text-xs font-semibold text-white sm:h-9"
              >
                Inspect {analysis.flags.length} Flagged Clauses
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('letter')}
                className="btn-tactile btn-outline-hover inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--ink-primary)] sm:h-9"
              >
                Open Ready-to-Send Dispute Letter
              </button>
            </div>

            {/* Local Vector RAG Q&A */}
            <div className="mt-8 border-t border-[var(--border-hairline)] pt-6" dir="ltr">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--ink-primary)]">
                  <MessageSquare className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  <span>Ask about this document</span>
                </div>
                <span className="text-xs text-[var(--ink-muted)]">
                  {byok.enabled && byok.apiKey
                    ? `BYOK ${byok.provider.toUpperCase()} (PII redacted)`
                    : 'Local MiniLM Vector RAG'}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {suggestedQuestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={isAsking}
                    onClick={() => onAskQuestion(q)}
                    className="btn-tactile btn-outline-hover rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <div className="mt-3 flex gap-2">
                <label htmlFor="doc-qa-input" className="sr-only">
                  Ask a question about this document
                </label>
                <input
                  id="doc-qa-input"
                  data-testid="qa-input"
                  type="text"
                  value={questionInput}
                  onChange={(e) => setQuestionInput(e.target.value)}
                  onKeyDown={handleQaKeyDown}
                  placeholder="Ask about a charge, clause, or deadline..."
                  className="h-10 flex-1 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--ink-primary)] sm:h-9 sm:text-xs"
                />
                <button
                  type="button"
                  disabled={isAsking || !questionInput.trim()}
                  onClick={handleAskSubmit}
                  data-testid="qa-submit-btn"
                  className="btn-tactile btn-primary-hover inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-control)] bg-[var(--accent)] px-4 text-xs font-semibold text-white disabled:opacity-50 sm:h-9"
                >
                  {isAsking ? 'Searching...' : 'Ask'}
                </button>
              </div>

              {qaHistory.length > 0 && (
                <div
                  className="mt-4 divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]"
                  data-testid="qa-history"
                >
                  {qaHistory.map((item) => (
                    <div key={item.id} className="py-3.5 text-xs">
                      <div className="font-semibold text-[var(--ink-primary)]">
                        {item.question}
                      </div>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                        {item.answer}
                      </p>
                      {item.citations[0] && (
                        <div className="mt-2 border-l-2 border-[var(--border-strong)] pl-2.5 text-[11px] text-[var(--ink-muted)]">
                          Matched clause (<span className="type-code">cosine {item.citations[0].score}</span>):{' '}
                          &ldquo;{item.citations[0].quote.slice(0, 120)}
                          {item.citations[0].quote.length > 120 ? '...' : ''}&rdquo;
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= TAB 2: RED FLAGS (Zero Nested Cards) ================= */}
        {activeTab === 'flags' && (
          <div
            className="-mx-5 -my-6 divide-y divide-[var(--border-hairline)]"
            data-testid="flags-panel"
          >
            {analysis.flags.map((flag) => {
              const tFlag = translated?.flags[flag.id];
              const isActive = flag.id === activeFlagId;
              const sevMeta =
                flag.severity === 'critical'
                  ? {
                      icon: (
                        <AlertOctagon
                          className="h-4 w-4 text-[var(--critical-ink)]"
                          aria-hidden="true"
                        />
                      ),
                      textTone: 'text-[var(--critical-ink)]',
                      label: 'Critical',
                    }
                  : flag.severity === 'caution'
                    ? {
                        icon: (
                          <AlertTriangle
                            className="h-4 w-4 text-[var(--caution-ink)]"
                            aria-hidden="true"
                          />
                        ),
                        textTone: 'text-[var(--caution-ink)]',
                        label: 'Caution',
                      }
                    : {
                        icon: (
                          <ShieldCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                        ),
                        textTone: 'text-[var(--accent)]',
                        label: 'Protected right',
                      };

              return (
                <article
                  key={flag.id}
                  data-testid={`flag-card-${flag.ruleId}`}
                  className={`px-5 py-5 transition-colors duration-150 ${
                    isActive
                      ? 'bg-[var(--bg-canvas)]/75 shadow-[inset_3px_0_0_var(--accent)]'
                      : 'bg-[var(--bg-surface)]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectFlag(flag.id)}
                      className="flex items-start gap-2.5 text-left"
                    >
                      <span className="mt-0.5 shrink-0">{sevMeta.icon}</span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className={`font-semibold ${sevMeta.textTone}`}>
                            {sevMeta.label}
                          </span>
                          <span className="text-[var(--ink-muted)]">· {flag.category}</span>
                        </div>
                        <h3 className="mt-1 text-[15px] font-semibold leading-snug text-[var(--ink-primary)]">
                          {tFlag?.title ?? flag.title}
                        </h3>
                      </div>
                    </button>

                    <div className="flex items-center gap-2">
                      {flag.estimatedImpactUsd && (
                        <span className="rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-0.5 tabular-nums text-xs font-bold text-[var(--critical-ink)]">
                          ${flag.estimatedImpactUsd.toLocaleString('en-US')}
                        </span>
                      )}
                      {flag.deadlineDays && (
                        <span className="rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-0.5 tabular-nums text-xs font-semibold text-[var(--caution-ink)]">
                          {flag.deadlineDays}-day window
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Unboxed typographic quote instead of nested bordered card */}
                  <blockquote className="mt-3 border-l-2 border-[var(--border-strong)] pl-3 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                    &ldquo;{flag.quotedText}&rdquo;
                  </blockquote>

                  <p className="mt-3 text-sm leading-relaxed text-[var(--ink-primary)]">
                    {tFlag?.plainExplanation ?? flag.plainExplanation}
                  </p>

                  <div className="mt-3 space-y-1 text-xs leading-relaxed">
                    <div className="text-[var(--ink-secondary)]">
                      <strong className="font-semibold text-[var(--ink-primary)]">
                        Legal basis:
                      </strong>{' '}
                      {flag.statutoryCitation}
                    </div>
                    <div className="text-[var(--ink-secondary)]">
                      <strong className="font-semibold text-[var(--ink-primary)]">
                        Next step:
                      </strong>{' '}
                      {tFlag?.recommendedAction ?? flag.recommendedAction}
                    </div>
                  </div>

                  <div
                    dir="ltr"
                    className="mt-3.5 flex flex-wrap items-center justify-between gap-2 pt-2 text-xs"
                  >
                    <span className="tabular-nums text-[11px] text-[var(--ink-muted)]">
                      MiniLM cosine <span className="type-code">{flag.semanticScore.toFixed(2)}</span>{' '}
                      · DeBERTa NLI <span className="type-code">{flag.nliScore.toFixed(2)}</span>
                    </span>

                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ink-primary)]">
                      <input
                        type="checkbox"
                        checked={flag.includedInLetter}
                        onChange={() => onToggleFlagInLetter(flag.id)}
                        className="h-4 w-4 accent-[var(--accent)]"
                      />
                      Include in dispute letter
                    </label>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* ================= TAB 3: ACTION PLAN (Hairline Checklist) ================= */}
        {activeTab === 'actions' && (
          <div data-testid="actions-panel">
            <div className="flex items-baseline justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold tracking-tight text-[var(--ink-primary)]">
                  Step-by-step defense checklist
                </h3>
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  Follow these ordered steps to protect your rights and build a written paper trail.
                </p>
              </div>
              <span className="tabular-nums text-xs font-semibold text-[var(--accent)]">
                {completedActions}/{analysis.actions.length} completed
              </span>
            </div>

            <ol className="mt-5 -mx-5 divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]">
              {analysis.actions.map((step) => {
                const tStep = translated?.actions[step.id];
                return (
                  <li
                    key={step.id}
                    className={`px-5 py-4 transition-colors duration-150 ${
                      step.completed ? 'bg-[var(--bg-canvas)]/60' : 'bg-[var(--bg-surface)]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        aria-pressed={step.completed}
                        onClick={() => onToggleActionDone(step.id)}
                        aria-label={`Mark step ${step.order} complete`}
                        className={`btn-tactile mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[var(--radius-inner)] border ${
                          step.completed
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                            : 'border-[var(--border-strong)] bg-[var(--bg-canvas)]'
                        }`}
                      >
                        {step.completed && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4
                            className={`text-sm font-semibold ${
                              step.completed
                                ? 'text-[var(--ink-muted)]'
                                : 'text-[var(--ink-primary)]'
                            }`}
                          >
                            <span className="tabular-nums">{step.order}.</span>{' '}
                            {tStep?.title ?? step.title}
                            {step.completed && (
                              <span className="ml-2 text-xs font-medium text-[var(--accent)]">
                                Done
                              </span>
                            )}
                          </h4>

                          {step.deadlineDays && (
                            <button
                              type="button"
                              onClick={() =>
                                handleDownloadIcs(step.title, step.detail, step.deadlineDays!)
                              }
                              className="btn-tactile btn-outline-hover inline-flex h-8 items-center gap-1 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 text-[11px] font-medium text-[var(--accent)]"
                            >
                              <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                              <span className="tabular-nums">
                                Add {step.deadlineDays}d Reminder (.ics)
                              </span>
                            </button>
                          )}
                        </div>

                        <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {tStep?.detail ?? step.detail}
                        </p>

                        {step.statutoryCitation && (
                          <div className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
                            Authority: {step.statutoryCitation}
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        )}

        {/* ================= TAB 4: DISPUTE LETTER STUDIO ================= */}
        {activeTab === 'letter' && (
          <div data-testid="letter-panel">
            <div className="no-print flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold tracking-tight text-[var(--ink-primary)]">
                  Formal dispute & appeal letter
                </h3>
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  Assembled from {analysis.flags.filter((f) => f.includedInLetter).length} selected
                  finding(s). Edit details below before sending.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {byok.enabled && byok.apiKey && (
                  <button
                    type="button"
                    disabled={isPolishing}
                    onClick={handlePolishWithByok}
                    className="btn-tactile inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--accent)] bg-[var(--accent-tint)] px-3 text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isPolishing ? 'Polishing...' : 'Polish with BYOK'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleCopyLetter}
                  data-testid="copy-letter-btn"
                  className="btn-tactile btn-outline-hover inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--ink-primary)]"
                >
                  {copied ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  data-testid="download-letter-btn"
                  className="btn-tactile btn-outline-hover inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--ink-primary)]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>.TXT</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn-tactile btn-primary-hover inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] bg-[var(--accent)] px-3.5 text-xs font-semibold text-white"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Print / Save PDF</span>
                </button>
              </div>
            </div>

            {/* Clean Hairline-Separated Metadata Fields (No nested card wrapper) */}
            <div className="no-print mt-5 grid gap-3.5 border-t border-[var(--border-hairline)] pt-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="meta-sender"
                  className="block text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Your full name
                </label>
                <input
                  id="meta-sender"
                  type="text"
                  autoComplete="name"
                  value={analysis.metadata.senderName}
                  onChange={(e) => {
                    setCustomLetterOverride(null);
                    onUpdateMetadata({ senderName: e.target.value });
                  }}
                  className="mt-1 h-9 w-full rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--ink-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="meta-account"
                  className="block text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Account / case reference #
                </label>
                <input
                  id="meta-account"
                  type="text"
                  value={analysis.metadata.accountOrCaseId}
                  onChange={(e) => {
                    setCustomLetterOverride(null);
                    onUpdateMetadata({ accountOrCaseId: e.target.value });
                  }}
                  className="type-code mt-1 h-9 w-full rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--ink-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="meta-recipient"
                  className="block text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Recipient organization
                </label>
                <input
                  id="meta-recipient"
                  type="text"
                  value={analysis.metadata.recipientOrg}
                  onChange={(e) => {
                    setCustomLetterOverride(null);
                    onUpdateMetadata({ recipientOrg: e.target.value });
                  }}
                  className="mt-1 h-9 w-full rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--ink-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="meta-address"
                  className="block text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Your return address
                </label>
                <input
                  id="meta-address"
                  type="text"
                  autoComplete="street-address"
                  value={analysis.metadata.senderAddress}
                  onChange={(e) => {
                    setCustomLetterOverride(null);
                    onUpdateMetadata({ senderAddress: e.target.value });
                  }}
                  className="mt-1 h-9 w-full rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--ink-primary)]"
                />
              </div>
            </div>

            {/* Distinct Printable Formal Letter Sheet */}
            <textarea
              aria-label="Formal dispute letter content"
              data-testid="letter-textarea"
              rows={20}
              value={letterText}
              onChange={(e) => setCustomLetterOverride(e.target.value)}
              className="print-letter-sheet type-editorial mt-5 w-full rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[#FFFEFC] p-5 text-[15px] leading-[1.68] text-[var(--ink-primary)]"
            />

            <p className="no-print mt-3 text-[11px] leading-relaxed text-[var(--ink-muted)]">
              Educational advocacy notice: ClearRights provides plain-language billing and legal
              information to help you assert published statutory rights. It is not a law firm and
              does not constitute formal legal representation.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
