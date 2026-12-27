import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Cpu,
  FileImage,
  FileSearch,
  FileText,
  Landmark,
  Lock,
  ScanLine,
  ScrollText,
  Stethoscope,
  Upload,
} from 'lucide-react';
import { SAMPLE_DOCUMENTS, type SampleDocument } from '../data/sampleDocuments';
import type { AnalysisProgress } from '../types/analysis';

interface IntakeStudioProps {
  isAnalyzing: boolean;
  progress: AnalysisProgress | null;
  error: string | null;
  onSubmitFile: (file: File) => void;
  onSubmitText: (title: string, text: string) => void;
  onSelectSample: (sample: SampleDocument, useImageOcr?: boolean) => void;
}

const MIN_PASTE_CHARS = 25;

export function IntakeStudio({
  isAnalyzing,
  progress,
  error,
  onSubmitFile,
  onSubmitText,
  onSelectSample,
}: IntakeStudioProps) {
  const [mode, setMode] = useState<'upload' | 'paste'>('upload');
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [pasteError, setPasteError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pasteTextareaRef = useRef<HTMLTextAreaElement>(null);

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onSubmitFile(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onSubmitFile(file);
    e.target.value = '';
  };

  const handlePasteChange = (next: string) => {
    setPasteText(next);
    if (pasteError && next.trim().length >= MIN_PASTE_CHARS) {
      setPasteError(null);
    }
  };

  const handlePasteSubmit = () => {
    const trimmed = pasteText.trim();
    if (trimmed.length < MIN_PASTE_CHARS) {
      setPasteError(
        `Paste at least ${MIN_PASTE_CHARS} characters of document text (${trimmed.length}/${MIN_PASTE_CHARS} entered) so the local models have enough context.`
      );
      pasteTextareaRef.current?.focus();
      return;
    }
    setPasteError(null);
    onSubmitText(pasteTitle.trim() || 'Pasted Document', trimmed);
  };

  const iconForDomain = (domain: SampleDocument['domain']) => {
    if (domain === 'medical') {
      return <Stethoscope className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />;
    }
    if (domain === 'lease') {
      return <ScrollText className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />;
    }
    return <Landmark className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />;
  };

  const progressRatio = progress ? Math.min(1, Math.max(0.06, progress.percent / 100)) : 0;

  return (
    <main id="main-content" className="mx-auto max-w-[1160px] px-4 py-10 sm:px-6 lg:py-14">
      <div className="max-w-2xl">
        <h1 className="type-editorial text-4xl font-semibold leading-[1.06] tracking-tight text-[var(--ink-primary)] sm:text-5xl">
          Read the fine print privately.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[var(--ink-secondary)] sm:text-[17px]">
          Audit medical bills, residential leases, and benefits denials inside your browser.
          ClearRights runs local OCR and transformer models to flag overcharges, unlawful clauses,
          and appeal deadlines—then drafts a formal dispute letter without uploading your records.
        </p>
      </div>

      {/* Progress banner using GPU-composited scaleX transform */}
      {isAnalyzing && progress && (
        <div
          role="status"
          aria-live="polite"
          data-testid="analysis-progress"
          className="mt-8 rounded-[var(--radius-outer)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Cpu className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
              <div>
                <div className="text-sm font-semibold text-[var(--ink-primary)]">
                  {progress.message}
                </div>
                <div className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  Running locally in your browser Web Worker · 0 bytes sent to external servers
                </div>
              </div>
            </div>
            <span className="tabular-nums text-sm font-semibold text-[var(--accent)]">
              {progress.percent}%
            </span>
          </div>
          <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-[var(--radius-inner)] bg-[var(--bg-subtle)]">
            <div
              className="h-full w-full origin-left bg-[var(--accent)]"
              style={{
                transform: `scaleX(${progressRatio})`,
                transition: 'transform 220ms var(--ease-out)',
              }}
            />
          </div>
        </div>
      )}

      {/* Neutral-surface error alert (carry state in icon + bold word, not loud one-hue box) */}
      {error && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2.5 rounded-[var(--radius-outer)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-sm text-[var(--ink-primary)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--critical-ink)]" aria-hidden="true" />
          <div>
            <strong className="font-semibold text-[var(--critical-ink)]">Unable to analyze —</strong>{' '}
            {error}
          </div>
        </div>
      )}

      {/* Main Intake Studio + Sample Scenarios */}
      <div className="mt-9 grid gap-10 lg:grid-cols-12">
        <section
          aria-label="Document intake"
          className="min-w-0 rounded-[var(--radius-outer)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
            {/* Sliding segmented toggle */}
            <div
              role="group"
              aria-label="Input method"
              className="relative grid grid-cols-2 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-[var(--radius-inner)] bg-[var(--bg-surface)] shadow-xs"
                style={{
                  transform: mode === 'upload' ? 'translateX(0%)' : 'translateX(100%)',
                  transition: 'transform 200ms var(--ease-in-out)',
                }}
              />
              <button
                type="button"
                aria-pressed={mode === 'upload'}
                onClick={() => setMode('upload')}
                className={`relative z-10 inline-flex h-8 items-center justify-center gap-1.5 rounded-[var(--radius-inner)] px-3 text-xs font-medium ${
                  mode === 'upload'
                    ? 'text-[var(--ink-primary)]'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Upload File</span>
              </button>
              <button
                type="button"
                aria-pressed={mode === 'paste'}
                onClick={() => setMode('paste')}
                data-testid="paste-tab-btn"
                className={`relative z-10 inline-flex h-8 items-center justify-center gap-1.5 rounded-[var(--radius-inner)] px-3 text-xs font-medium ${
                  mode === 'paste'
                    ? 'text-[var(--ink-primary)]'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Paste Text</span>
              </button>
            </div>

            <span className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
              <Lock className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
              Processed locally on this device
            </span>
          </div>

          {mode === 'upload' ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`mt-5 flex min-h-[268px] flex-col items-center justify-center rounded-[var(--radius-control)] border border-dashed px-6 py-10 text-center transition-colors duration-150 ${
                isDragging
                  ? 'border-[var(--accent)] bg-[var(--accent-tint)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-canvas)]/55'
              }`}
            >
              <FileSearch className="h-6 w-6 text-[var(--accent)]" aria-hidden="true" />
              <p className="mt-3.5 text-base font-medium text-[var(--ink-primary)]">
                Drop a medical bill, lease agreement, or benefits letter here
              </p>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--ink-secondary)]">
                Accepts native or scanned PDFs, phone photos (PNG, JPG, WEBP via on-device
                Tesseract OCR), and plain text files.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md,application/pdf,image/*,text/plain"
                onChange={handleFileChange}
                className="sr-only"
                id="document-upload-input"
                data-testid="file-upload-input"
              />

              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => fileInputRef.current?.click()}
                className="btn-tactile btn-primary-hover mt-6 inline-flex h-11 items-center gap-2 rounded-[var(--radius-control)] bg-[var(--accent)] px-5 text-sm font-medium text-white disabled:opacity-50 sm:h-10"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>Choose Document from Device</span>
              </button>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="paste-title"
                  className="block text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Document title (optional)
                </label>
                <input
                  id="paste-title"
                  type="text"
                  value={pasteTitle}
                  onChange={(e) => setPasteTitle(e.target.value)}
                  placeholder="e.g., Mercy Hospital ER Bill or Lease Section 4"
                  className="mt-1.5 h-10 w-full rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--ink-primary)]"
                />
              </div>

              <div>
                <div className="flex items-baseline justify-between">
                  <label
                    htmlFor="paste-body"
                    className="block text-xs font-medium text-[var(--ink-secondary)]"
                  >
                    Document text
                  </label>
                  <span className="tabular-nums text-[11px] text-[var(--ink-muted)]">
                    {pasteText.trim().length} characters
                  </span>
                </div>
                <textarea
                  ref={pasteTextareaRef}
                  id="paste-body"
                  data-testid="paste-textarea"
                  aria-invalid={Boolean(pasteError)}
                  aria-describedby={pasteError ? 'paste-error' : 'paste-hint'}
                  rows={8}
                  value={pasteText}
                  onChange={(e) => handlePasteChange(e.target.value)}
                  placeholder="Paste billing lines, lease paragraphs, or benefits denial text here..."
                  className={`mt-1.5 w-full rounded-[var(--radius-control)] border bg-[var(--bg-canvas)] p-3 text-sm leading-relaxed text-[var(--ink-primary)] ${
                    pasteError ? 'border-[var(--critical-ink)]' : 'border-[var(--border-hairline)]'
                  }`}
                />
                {pasteError ? (
                  <p
                    id="paste-error"
                    role="alert"
                    data-testid="paste-error"
                    className="mt-1.5 text-xs font-medium text-[var(--critical-ink)]"
                  >
                    {pasteError}
                  </p>
                ) : (
                  <p id="paste-hint" className="mt-1.5 text-xs text-[var(--ink-muted)]">
                    Enter at least 25 characters for clause embedding and risk verification.
                  </p>
                )}
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={handlePasteSubmit}
                  data-testid="analyze-paste-btn"
                  className="btn-tactile btn-primary-hover inline-flex h-11 items-center gap-2 rounded-[var(--radius-control)] bg-[var(--accent)] px-5 text-sm font-medium text-white disabled:opacity-50 sm:h-10"
                >
                  <span>Analyze On-Device</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Realistic One-Click Samples (Calm secondary actions so Upload remains the primary CTA) */}
        <section aria-label="Sample documents" className="min-w-0 lg:col-span-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold tracking-tight text-[var(--ink-primary)]">
              Try a realistic sample
            </h2>
            <span className="text-xs text-[var(--ink-muted)]">Runs live on-device AI</span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Test every protection track immediately, including a real scanned hospital bill run
            through browser OCR.
          </p>

          <div className="mt-4 divide-y divide-[var(--border-hairline)] rounded-[var(--radius-outer)] border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {SAMPLE_DOCUMENTS.map((sample) => (
              <div key={sample.id} className="p-4">
                <div className="flex items-center gap-2">
                  {iconForDomain(sample.domain)}
                  <span className="text-xs font-semibold text-[var(--accent)]">
                    {sample.badge}
                  </span>
                  <span className="tabular-nums text-xs text-[var(--ink-muted)]">
                    · {sample.highlightStat}
                  </span>
                </div>

                <h3 className="mt-1.5 text-sm font-semibold text-[var(--ink-primary)]">
                  {sample.title}
                </h3>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {sample.subtitle}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    data-testid={`load-${sample.id}`}
                    onClick={() => onSelectSample(sample, false)}
                    className="btn-tactile btn-outline-hover inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-primary)] disabled:opacity-50 sm:h-8"
                  >
                    <span>Analyze Sample</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                  </button>

                  {sample.imageSampleUrl && (
                    <button
                      type="button"
                      disabled={isAnalyzing}
                      data-testid={`ocr-${sample.id}`}
                      onClick={() => onSelectSample(sample, true)}
                      className="btn-tactile btn-outline-hover inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--ink-secondary)] disabled:opacity-50 sm:h-8"
                    >
                      <FileImage className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                      <span>Run Image OCR Scan</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Grounded Technical Pipeline Strip */}
      <section
        aria-label="How ClearRights works"
        className="mt-14 grid gap-8 border-t border-[var(--border-hairline)] pt-8 sm:grid-cols-3"
      >
        <div>
          <div className="flex items-center gap-2">
            <ScanLine className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
              Local OCR & PII Shield
            </h3>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Extracts text from PDFs and phone scans using <code className="type-code">pdf.js</code>{' '}
            and <code className="type-code">Tesseract.js</code>, masking SSNs and account numbers
            before anything leaves your browser.
          </p>
        </div>

        <div>
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
              Two-Stage Transformer Audit
            </h3>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
            <code className="type-code">all-MiniLM-L6-v2</code> embeds every clause against federal
            billing and housing protections, verified by <code className="type-code">DeBERTa-v3</code>{' '}
            zero-shot NLI and CPT code checks.
          </p>
        </div>

        <div>
          <div className="flex items-center gap-2">
            <ScrollText className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
              Multilingual & Letter-Ready
            </h3>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Translates findings into Spanish, Arabic (RTL), French, and Chinese on-device, then
            assembles a formal statutory dispute letter ready to copy or print to PDF.
          </p>
        </div>
      </section>
    </main>
  );
}
