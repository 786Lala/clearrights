import { useMemo, useState } from 'react';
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
}: DefenseWorkbenchProps) {
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('summary');
  const [copied, setCopied] = useState(false);
  const [customLetterOverride, setCustomLetterOverride] = useState<string | null>(null);
  const [isPolishing, setIsPolishing] = useState(false);
  const [questionInput, setQuestionInput] = useState('');

  const langMeta = SUPPORTED_LANGUAGES.find((l) => l.code === language) ?? SUPPORTED_LANGUAGES[0];

  const generatedLetter = useMemo(
    () => buildDisputeLetter(analysis.domain, analysis.flags, analysis.metadata),
    [analysis.domain, analysis.flags, analysis.metadata]
  );

  const letterText = customLetterOverride ?? generatedLetter;

  const criticalCount = analysis.flags.filter((f) => f.severity === 'critical').length;
  const completedActions = analysis.actions.filter((a) => a.completed).length;

  const handleCopyLetter = async () => {
    await navigator.clipboard.writeText(letterText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([letterText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ClearRights-Dispute-Letter-${analysis.metadata.accountOrCaseId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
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
  };

  const handlePolishWithByok = async () => {
    if (!byok.enabled || !byok.apiKey.trim()) return;
    setIsPolishing(true);
    try {
      const polished = await polishLetterWithByok(byok, letterText);
      setCustomLetterOverride(polished);
    } finally {
      setIsPolishing(false);
    }
  };

  const handleAskSubmit = () => {
    if (!questionInput.trim() || isAsking) return;
    onAskQuestion(questionInput.trim());
    setQuestionInput('');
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

  return (
    <section
      aria-label="Defense workbench"
      className="flex flex-col rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
    >
      {/* Tab Bar */}
      <div
        role="tablist"
        aria-label="Analysis views"
        className="no-print flex flex-wrap border-b border-[var(--border-hairline)] px-3 pt-2"
      >
        {(
          [
            { id: 'summary', label: 'Plain Summary', icon: FileCheck2 },
            { id: 'flags', label: `Red Flags (${analysis.flags.length})`, icon: AlertOctagon },
            {
              id: 'actions',
              label: `Action Plan (${completedActions}/${analysis.actions.length})`,
              icon: ListChecks,
            },
            { id: 'letter', label: 'Dispute Letter', icon: Send },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={selected}
              data-testid={`tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`-mb-px inline-flex items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs font-semibold ${
                selected
                  ? 'border-[var(--accent)] text-[var(--accent)]'
                  : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Translation status bar when non-English */}
      {language !== 'en' && (
        <div
          dir={langMeta.dir}
          data-testid="translation-status-banner"
          className="no-print flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2 text-xs text-[var(--ink-secondary)]"
        >
          <span className="inline-flex items-center gap-1.5">
            <Globe className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            {isTranslating ? (
              <span>Translating into {langMeta.nativeLabel} on-device...</span>
            ) : translated ? (
              <span>
                Showing <strong>{langMeta.nativeLabel}</strong>
                {langMeta.dir === 'rtl' ? ' (RTL layout)' : ''} · {translated.modelId}
              </span>
            ) : null}
          </span>
        </div>
      )}

      {/* Tab Content */}
      <div
        dir={activeTab === 'letter' ? 'ltr' : langMeta.dir}
        className="flex-1 overflow-y-auto p-5"
      >
        {/* ================= TAB 1: SUMMARY ================= */}
        {activeTab === 'summary' && (
          <div className="space-y-6" data-testid="summary-panel">
            {/* Domain & Metrics Strip */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
                <div className="text-xs font-medium text-[var(--ink-secondary)]">
                  {analysis.domain === 'medical'
                    ? 'Disputable charges'
                    : analysis.domain === 'lease'
                      ? 'Unlawful clauses'
                      : 'Urgent window'}
                </div>
                <div
                  data-testid="headline-impact-metric"
                  className="mt-1 tabular-nums text-2xl font-bold tracking-tight text-[var(--critical-ink)]"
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

              <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
                <div className="text-xs font-medium text-[var(--ink-secondary)]">
                  Findings audited
                </div>
                <div className="mt-1 tabular-nums text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
                  {analysis.flags.length}
                </div>
              </div>

              <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
                <div className="text-xs font-medium text-[var(--ink-secondary)]">
                  Reading level
                </div>
                <div className="mt-1 tabular-nums text-2xl font-bold tracking-tight text-[var(--accent)]">
                  G{Math.round(analysis.originalReadingGrade)} → G{Math.round(analysis.plainReadingGrade)}
                </div>
              </div>

              <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
                <div className="text-xs font-medium text-[var(--ink-secondary)]">
                  Domain confidence
                </div>
                <div className="mt-1 tabular-nums text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
                  {Math.round(analysis.domainConfidence * 100)}%
                </div>
              </div>
            </div>

            {/* Plain-Language Brief */}
            <div>
              <h3 className="font-serif-editorial text-2xl font-semibold leading-snug text-[var(--ink-primary)]">
                {displayHeadline}
              </h3>

              <ul className="mt-4 space-y-3">
                {displayBullets.map((bullet, idx) => (
                  <li
                    key={idx}
                    className="flex gap-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/55 p-3.5 text-sm leading-relaxed text-[var(--ink-primary)]"
                  >
                    <span className="mt-0.5 font-mono-tabular text-xs font-semibold text-[var(--accent)]">
                      {idx + 1}.
                    </span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setActiveTab('flags')}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--accent)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                Inspect {analysis.flags.length} Flagged Clauses
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('letter')}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
              >
                Open Ready-to-Send Dispute Letter
              </button>
            </div>

            {/* On-Device Vector RAG Q&A */}
            <div className="border-t border-[var(--border-hairline)] pt-5" dir="ltr">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                  <MessageSquare className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                  <span>Ask About This Document</span>
                </div>
                <span className="font-mono-tabular text-[11px] text-[var(--ink-muted)]">
                  {byok.enabled && byok.apiKey
                    ? `BYOK ${byok.provider.toUpperCase()} (PII redacted)`
                    : 'Local MiniLM Vector RAG'}
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {suggestedQuestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={isAsking}
                    onClick={() => onAskQuestion(q)}
                    className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--ink-primary)]"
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
                  onKeyDown={(e) => e.key === 'Enter' && handleAskSubmit()}
                  placeholder="Ask about a charge, clause, or deadline..."
                  className="h-9 flex-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--ink-primary)]"
                />
                <button
                  type="button"
                  disabled={isAsking || !questionInput.trim()}
                  onClick={handleAskSubmit}
                  data-testid="qa-submit-btn"
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--accent)] px-3.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
                >
                  Ask
                </button>
              </div>

              {qaHistory.length > 0 && (
                <div className="mt-3 space-y-2.5" data-testid="qa-history">
                  {qaHistory.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-3 text-xs"
                    >
                      <div className="font-semibold text-[var(--ink-primary)]">
                        Q: {item.question}
                      </div>
                      <p className="mt-1.5 leading-relaxed text-[var(--ink-secondary)]">
                        {item.answer}
                      </p>
                      {item.citations[0] && (
                        <div className="mt-2 border-t border-[var(--border-hairline)] pt-1.5 font-mono-tabular text-[11px] text-[var(--ink-muted)]">
                          Matched clause (cosine {item.citations[0].score}): &ldquo;
                          {item.citations[0].quote.slice(0, 120)}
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

        {/* ================= TAB 2: RED FLAGS ================= */}
        {activeTab === 'flags' && (
          <div className="space-y-3.5" data-testid="flags-panel">
            {analysis.flags.map((flag) => {
              const tFlag = translated?.flags[flag.id];
              const isActive = flag.id === activeFlagId;
              const sevStyles =
                flag.severity === 'critical'
                  ? {
                      badge: 'bg-[var(--critical-bg)] text-[var(--critical-ink)] border-[var(--critical-border)]',
                      icon: <AlertOctagon className="h-4 w-4 text-[var(--critical-ink)]" aria-hidden="true" />,
                      label: 'Critical',
                    }
                  : flag.severity === 'caution'
                    ? {
                        badge: 'bg-[var(--caution-bg)] text-[var(--caution-ink)] border-[var(--caution-border)]',
                        icon: <AlertTriangle className="h-4 w-4 text-[var(--caution-ink)]" aria-hidden="true" />,
                        label: 'Caution',
                      }
                    : {
                        badge: 'bg-[var(--accent-tint)] text-[var(--accent)] border-[var(--accent-border)]',
                        icon: <ShieldCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />,
                        label: 'Protected Right',
                      };

              return (
                <article
                  key={flag.id}
                  data-testid={`flag-card-${flag.ruleId}`}
                  className={`rounded-lg border p-4 transition-colors ${
                    isActive
                      ? 'border-[var(--accent)] bg-[var(--accent-tint)]/35'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectFlag(flag.id)}
                      className="flex items-start gap-2.5 text-left"
                    >
                      <span className="mt-0.5 shrink-0">{sevStyles.icon}</span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${sevStyles.badge}`}
                          >
                            {sevStyles.label}
                          </span>
                          <span className="text-xs text-[var(--ink-muted)]">{flag.category}</span>
                        </div>
                        <h3 className="mt-1 text-sm font-semibold text-[var(--ink-primary)]">
                          {tFlag?.title ?? flag.title}
                        </h3>
                      </div>
                    </button>

                    <div className="flex items-center gap-2">
                      {flag.estimatedImpactUsd && (
                        <span className="rounded bg-[var(--critical-bg)] px-2 py-0.5 tabular-nums text-xs font-semibold text-[var(--critical-ink)]">
                          ${flag.estimatedImpactUsd.toLocaleString('en-US')}
                        </span>
                      )}
                      {flag.deadlineDays && (
                        <span className="rounded bg-[var(--caution-bg)] px-2 py-0.5 tabular-nums text-xs font-semibold text-[var(--caution-ink)]">
                          {flag.deadlineDays}d window
                        </span>
                      )}
                    </div>
                  </div>

                  <blockquote className="mt-3 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 font-mono-tabular text-xs text-[var(--ink-secondary)]">
                    &ldquo;{flag.quotedText}&rdquo;
                  </blockquote>

                  <p className="mt-3 text-sm leading-relaxed text-[var(--ink-primary)]">
                    {tFlag?.plainExplanation ?? flag.plainExplanation}
                  </p>

                  <div className="mt-3 space-y-1.5 border-t border-[var(--border-hairline)] pt-2.5 text-xs">
                    <div className="text-[var(--ink-secondary)]">
                      <strong className="text-[var(--ink-primary)]">Legal Basis:</strong>{' '}
                      {flag.statutoryCitation}
                    </div>
                    <div className="text-[var(--ink-secondary)]">
                      <strong className="text-[var(--ink-primary)]">Next Step:</strong>{' '}
                      {tFlag?.recommendedAction ?? flag.recommendedAction}
                    </div>
                  </div>

                  <div
                    dir="ltr"
                    className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5"
                  >
                    <span className="font-mono-tabular text-[11px] text-[var(--ink-muted)]">
                      MiniLM cosine {flag.semanticScore.toFixed(2)} · DeBERTa NLI{' '}
                      {flag.nliScore.toFixed(2)}
                    </span>

                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)]">
                      <input
                        type="checkbox"
                        checked={flag.includedInLetter}
                        onChange={() => onToggleFlagInLetter(flag.id)}
                        className="h-3.5 w-3.5 accent-[var(--accent)]"
                      />
                      Include in dispute letter
                    </label>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* ================= TAB 3: ACTION PLAN ================= */}
        {activeTab === 'actions' && (
          <div className="space-y-4" data-testid="actions-panel">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif-editorial text-xl font-semibold text-[var(--ink-primary)]">
                  Step-by-Step Defense Checklist
                </h3>
                <p className="text-xs text-[var(--ink-secondary)]">
                  Follow these ordered steps to protect your rights and build a written paper trail.
                </p>
              </div>
              <span className="font-mono-tabular text-xs font-semibold text-[var(--accent)]">
                {completedActions}/{analysis.actions.length} done
              </span>
            </div>

            <div className="space-y-2.5">
              {analysis.actions.map((step) => {
                const tStep = translated?.actions[step.id];
                return (
                  <div
                    key={step.id}
                    className={`rounded-lg border p-4 transition-colors ${
                      step.completed
                        ? 'border-[var(--accent-border)] bg-[var(--accent-tint)]/40'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => onToggleActionDone(step.id)}
                        aria-label={`Mark step ${step.order} complete`}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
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
                                ? 'text-[var(--ink-secondary)] line-through'
                                : 'text-[var(--ink-primary)]'
                            }`}
                          >
                            {step.order}. {tStep?.title ?? step.title}
                          </h4>

                          {step.deadlineDays && (
                            <button
                              type="button"
                              onClick={() =>
                                handleDownloadIcs(
                                  step.title,
                                  step.detail,
                                  step.deadlineDays!
                                )
                              }
                              className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)] hover:border-[var(--accent)]"
                            >
                              <CalendarPlus className="h-3 w-3" aria-hidden="true" />
                              Add {step.deadlineDays}d Reminder (.ics)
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
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= TAB 4: DISPUTE LETTER ================= */}
        {activeTab === 'letter' && (
          <div className="space-y-4" data-testid="letter-panel">
            <div className="no-print flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-serif-editorial text-xl font-semibold text-[var(--ink-primary)]">
                  Formal Dispute & Appeal Letter
                </h3>
                <p className="text-xs text-[var(--ink-secondary)]">
                  Automatically assembled from your{' '}
                  {analysis.flags.filter((f) => f.includedInLetter).length} selected finding(s).
                  Edit fields below before sending.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {byok.enabled && byok.apiKey && (
                  <button
                    type="button"
                    disabled={isPolishing}
                    onClick={handlePolishWithByok}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--accent)] bg-[var(--accent-tint)] px-3 text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {isPolishing ? 'Polishing...' : 'Polish with BYOK'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleCopyLetter}
                  data-testid="copy-letter-btn"
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
                >
                  {copied ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {copied ? 'Copied' : 'Copy'}
                </button>

                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  data-testid="download-letter-btn"
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  .TXT
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  Print / Save PDF
                </button>
              </div>
            </div>

            {/* Editable Metadata Fields */}
            <div className="no-print grid gap-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="meta-sender"
                  className="block text-[11px] font-medium text-[var(--ink-secondary)]"
                >
                  Your Full Name
                </label>
                <input
                  id="meta-sender"
                  type="text"
                  value={analysis.metadata.senderName}
                  onChange={(e) => {
                    setCustomLetterOverride(null);
                    onUpdateMetadata({ senderName: e.target.value });
                  }}
                  className="mt-1 h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--ink-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="meta-account"
                  className="block text-[11px] font-medium text-[var(--ink-secondary)]"
                >
                  Account / Case Reference #
                </label>
                <input
                  id="meta-account"
                  type="text"
                  value={analysis.metadata.accountOrCaseId}
                  onChange={(e) => {
                    setCustomLetterOverride(null);
                    onUpdateMetadata({ accountOrCaseId: e.target.value });
                  }}
                  className="mt-1 h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 font-mono-tabular text-xs text-[var(--ink-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="meta-recipient"
                  className="block text-[11px] font-medium text-[var(--ink-secondary)]"
                >
                  Recipient Organization
                </label>
                <input
                  id="meta-recipient"
                  type="text"
                  value={analysis.metadata.recipientOrg}
                  onChange={(e) => {
                    setCustomLetterOverride(null);
                    onUpdateMetadata({ recipientOrg: e.target.value });
                  }}
                  className="mt-1 h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--ink-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="meta-address"
                  className="block text-[11px] font-medium text-[var(--ink-secondary)]"
                >
                  Your Return Address
                </label>
                <input
                  id="meta-address"
                  type="text"
                  value={analysis.metadata.senderAddress}
                  onChange={(e) => {
                    setCustomLetterOverride(null);
                    onUpdateMetadata({ senderAddress: e.target.value });
                  }}
                  className="mt-1 h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--ink-primary)]"
                />
              </div>
            </div>

            {/* Editable Formal Letter Paper */}
            <textarea
              aria-label="Formal dispute letter content"
              data-testid="letter-textarea"
              rows={20}
              value={letterText}
              onChange={(e) => setCustomLetterOverride(e.target.value)}
              className="print-letter-sheet w-full rounded-md border border-[var(--border-hairline)] bg-[#FFFEFC] p-5 font-serif-editorial text-sm leading-relaxed text-[var(--ink-primary)]"
            />

            <p className="no-print text-[11px] leading-relaxed text-[var(--ink-muted)]">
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
