import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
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
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handlePasteSubmit = () => {
    if (pasteText.trim().length < 25) return;
    onSubmitText(pasteTitle.trim() || 'Pasted Document', pasteText.trim());
  };

  const iconForDomain = (domain: SampleDocument['domain']) => {
    if (domain === 'medical') return <Stethoscope className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />;
    if (domain === 'lease') return <ScrollText className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />;
    return <Landmark className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />;
  };

  return (
    <main className="mx-auto max-w-[1160px] px-4 py-10 sm:px-6 lg:py-14">
      <div className="max-w-3xl">
        <h1 className="font-serif-editorial text-4xl font-semibold leading-[1.08] tracking-tight text-[var(--ink-primary)] sm:text-5xl">
          Read the fine print privately.
        </h1>
        <p className="mt-3.5 text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
          ClearRights runs neural OCR and transformer models inside your browser to audit medical
          bills, residential leases, and benefits denials — flagging overcharges, unlawful clauses,
          and appeal deadlines before drafting a formal dispute letter.
        </p>
      </div>

      {/* Progress banner while models/OCR execute */}
      {isAnalyzing && progress && (
        <div
          role="status"
          aria-live="polite"
          data-testid="analysis-progress"
          className="mt-8 rounded-lg border border-[var(--accent-border)] bg-[var(--bg-surface)] p-5"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Cpu className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
              <div>
                <div className="text-sm font-semibold text-[var(--ink-primary)]">
                  {progress.message}
                </div>
                <div className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  Running 100% locally in your browser Web Worker · 0 bytes sent to external servers
                </div>
              </div>
            </div>
            <span className="font-mono-tabular text-sm font-semibold text-[var(--accent)]">
              {progress.percent}%
            </span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-xs bg-[var(--bg-subtle)]">
            <div
              className="h-full rounded-xs bg-[var(--accent)] transition-[width] duration-200 ease-out"
              style={{ width: `${Math.max(8, progress.percent)}%` }}
            />
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-lg border border-[var(--critical-border)] bg-[var(--critical-bg)] px-4 py-3 text-sm text-[var(--critical-ink)]"
        >
          {error}
        </div>
      )}

      {/* Main Intake Panel + Quick Samples */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <section
          aria-label="Document intake"
          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 lg:col-span-7"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
            <div className="inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5">
              <button
                type="button"
                onClick={() => setMode('upload')}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                  mode === 'upload'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Upload PDF or Image
              </button>
              <button
                type="button"
                onClick={() => setMode('paste')}
                data-testid="paste-tab-btn"
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                  mode === 'paste'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                Paste Text
              </button>
            </div>

            <span className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)]">
              <Lock className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
              Stays on this device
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
              className={`mt-5 flex min-h-[250px] flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
                isDragging
                  ? 'border-[var(--accent)] bg-[var(--accent-tint)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-canvas)]/60 hover:border-[var(--accent)]'
              }`}
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--accent)]">
                <FileSearch className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-4 text-base font-medium text-[var(--ink-primary)]">
                Drop a medical bill, lease agreement, or benefits letter here
              </p>
              <p className="mt-1.5 max-w-md text-xs text-[var(--ink-secondary)]">
                Supports PDFs (text or scanned), phone photos (PNG/JPG/WEBP via on-device Tesseract
                OCR), and plain text files.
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
                className="mt-5 inline-flex h-10 items-center gap-2 rounded-md bg-[var(--accent)] px-5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Choose Document from Device
              </button>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              <div>
                <label
                  htmlFor="paste-title"
                  className="block text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Document Title (optional)
                </label>
                <input
                  id="paste-title"
                  type="text"
                  value={pasteTitle}
                  onChange={(e) => setPasteTitle(e.target.value)}
                  placeholder="e.g., Mercy Hospital ER Bill or Lease Section 4"
                  className="mt-1 h-10 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--ink-primary)]"
                />
              </div>
              <div>
                <label
                  htmlFor="paste-body"
                  className="block text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Document Text
                </label>
                <textarea
                  id="paste-body"
                  data-testid="paste-textarea"
                  rows={8}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder="Paste billing lines, lease paragraphs, or benefits denial text here..."
                  className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 font-mono-tabular text-xs leading-relaxed text-[var(--ink-primary)]"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--ink-muted)]">
                  Minimum 25 characters required for neural analysis
                </span>
                <button
                  type="button"
                  disabled={isAnalyzing || pasteText.trim().length < 25}
                  onClick={handlePasteSubmit}
                  data-testid="analyze-paste-btn"
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-[var(--accent)] px-4 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
                >
                  <span>Analyze On-Device</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Realistic One-Click Demo Scenarios */}
        <section aria-label="Sample documents" className="lg:col-span-5">
          <div className="flex items-baseline justify-between">
            <h2 className="font-serif-editorial text-xl font-semibold text-[var(--ink-primary)]">
              Try a Realistic Sample
            </h2>
            <span className="text-xs text-[var(--ink-muted)]">Runs live on-device AI</span>
          </div>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Test every protection track immediately — including a scanned medical bill image run
            through browser OCR.
          </p>

          <div className="mt-4 divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {SAMPLE_DOCUMENTS.map((sample) => (
              <div key={sample.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
                      {iconForDomain(sample.domain)}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-[var(--accent)]">
                          {sample.badge}
                        </span>
                        <span className="tabular-nums text-xs text-[var(--ink-muted)]">
                          · {sample.highlightStat}
                        </span>
                      </div>
                      <h3 className="mt-0.5 text-sm font-semibold text-[var(--ink-primary)]">
                        {sample.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                        {sample.subtitle}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 pl-9">
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    data-testid={`load-${sample.id}`}
                    onClick={() => onSelectSample(sample, false)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
                  >
                    <span>Analyze Sample</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  {sample.imageSampleUrl && (
                    <button
                      type="button"
                      disabled={isAnalyzing}
                      data-testid={`ocr-${sample.id}`}
                      onClick={() => onSelectSample(sample, true)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--accent)] disabled:opacity-50"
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
        className="mt-10 grid gap-6 border-t border-[var(--border-hairline)] pt-8 sm:grid-cols-3"
      >
        <div className="flex gap-3">
          <ScanLine className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
              Local OCR & PII Shield
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Extracts text from PDFs and phone scans using <code className="font-mono-tabular">pdf.js</code> and{' '}
              <code className="font-mono-tabular">Tesseract.js</code>, automatically flagging SSNs and account numbers before anything leaves your browser.
            </p>
          </div>
        </div>

        <div className="flex gap-3">
          <Cpu className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
              Two-Stage Transformer Audit
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
              <code className="font-mono-tabular">all-MiniLM-L6-v2</code> embeds every clause against federal billing & tenant protections, verified by{' '}
              <code className="font-mono-tabular">DeBERTa-v3</code> zero-shot NLI and CPT code checks.
            </p>
          </div>
        </div>

        <div className="flex gap-3">
          <ScrollText className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
              Multilingual & Letter-Ready
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Translates findings into Spanish, Arabic (RTL), French, and Chinese on-device, then
              compiles a formal statutory dispute letter ready to copy or print to PDF.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
