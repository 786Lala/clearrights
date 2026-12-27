import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ChevronDown,
  Cpu,
  Eye,
  FileImage,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import type { AnalysisResult, DetectedFlag, Severity } from '../types/analysis';

interface DocumentViewerProps {
  analysis: AnalysisResult;
  activeFlagId: string | null;
  piiMasked: boolean;
  onSelectFlag: (flagId: string) => void;
}

interface TextSegment {
  key: string;
  text: string;
  flag?: DetectedFlag;
  isPii?: boolean;
  piiLabel?: string;
}

function buildAnnotatedSegments(analysis: AnalysisResult, piiMasked: boolean): TextSegment[] {
  const { rawText, flags, piiEntities } = analysis;
  const boundaries = new Set<number>([0, rawText.length]);

  for (const flag of flags) {
    if (flag.start >= 0 && flag.end <= rawText.length && flag.start < flag.end) {
      boundaries.add(flag.start);
      boundaries.add(flag.end);
    }
  }

  if (piiMasked) {
    for (const pii of piiEntities) {
      if (pii.start >= 0 && pii.end <= rawText.length && pii.start < pii.end) {
        boundaries.add(pii.start);
        boundaries.add(pii.end);
      }
    }
  }

  const points = Array.from(boundaries).sort((a, b) => a - b);
  const sevRank: Record<Severity, number> = { critical: 0, caution: 1, protected: 2 };
  const segments: TextSegment[] = [];

  for (let i = 0; i < points.length - 1; i += 1) {
    const start = points[i];
    const end = points[i + 1];
    if (start >= end) continue;

    const pii = piiMasked
      ? piiEntities.find((p) => start >= p.start && end <= p.end)
      : undefined;

    if (pii) {
      if (start === pii.start) {
        segments.push({
          key: `pii-${pii.id}-${start}`,
          text: pii.masked,
          isPii: true,
          piiLabel: pii.label,
        });
      }
      continue;
    }

    const coveringFlags = flags
      .filter((f) => start >= f.start && end <= f.end)
      .sort((a, b) => sevRank[a.severity] - sevRank[b.severity]);

    segments.push({
      key: `seg-${start}-${end}`,
      text: rawText.slice(start, end),
      flag: coveringFlags[0],
    });
  }

  return segments;
}

export function DocumentViewer({
  analysis,
  activeFlagId,
  piiMasked,
  onSelectFlag,
}: DocumentViewerProps) {
  const [viewMode, setViewMode] = useState<'annotated' | 'scan'>('annotated');
  const [showTelemetry, setShowTelemetry] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  const segments = useMemo(
    () => buildAnnotatedSegments(analysis, piiMasked),
    [analysis, piiMasked]
  );

  useEffect(() => {
    if (!activeFlagId || viewMode !== 'annotated') return;
    const el = containerRef.current?.querySelector(`[data-flag-id="${activeFlagId}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeFlagId, viewMode]);

  const highlightClass = (severity: Severity) => {
    if (severity === 'critical') return 'doc-highlight-critical';
    if (severity === 'caution') return 'doc-highlight-caution';
    return 'doc-highlight-protected';
  };

  return (
    <section
      aria-label="Annotated source document"
      className="no-print flex flex-col overflow-hidden rounded-[var(--radius-outer)] border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-4 py-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            <h2 className="truncate text-base font-semibold tracking-tight text-[var(--ink-primary)]">
              {analysis.title}
            </h2>
          </div>

          {/* Non-color-only severity legend using distinct icons */}
          <div className="mt-1 flex flex-wrap items-center gap-3.5 text-xs text-[var(--ink-secondary)]">
            <span className="inline-flex items-center gap-1">
              <AlertOctagon className="h-3.5 w-3.5 text-[var(--critical-ink)]" aria-hidden="true" />
              <span>Critical</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <AlertTriangle className="h-3.5 w-3.5 text-[var(--caution-ink)]" aria-hidden="true" />
              <span>Caution</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
              <span>Protected right</span>
            </span>
          </div>
        </div>

        {analysis.sourcePreviewUrl && (
          <div
            role="group"
            aria-label="Document view mode"
            className="relative grid grid-cols-2 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-[var(--radius-inner)] bg-[var(--bg-surface)] shadow-xs"
              style={{
                transform: viewMode === 'annotated' ? 'translateX(0%)' : 'translateX(100%)',
                transition: 'transform 200ms var(--ease-in-out)',
              }}
            />
            <button
              type="button"
              aria-pressed={viewMode === 'annotated'}
              onClick={() => setViewMode('annotated')}
              className={`relative z-10 inline-flex h-7 items-center justify-center gap-1 rounded-[var(--radius-inner)] px-2.5 text-xs font-medium ${
                viewMode === 'annotated' ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-secondary)]'
              }`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Text</span>
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'scan'}
              onClick={() => setViewMode('scan')}
              className={`relative z-10 inline-flex h-7 items-center justify-center gap-1 rounded-[var(--radius-inner)] px-2.5 text-xs font-medium ${
                viewMode === 'scan' ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-secondary)]'
              }`}
            >
              <FileImage className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Scan</span>
            </button>
          </div>
        )}
      </div>

      {/* Neutral Privacy Shield Notice */}
      {piiMasked && analysis.piiEntities.length > 0 && (
        <div
          data-testid="pii-banner"
          className="flex items-center gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2 text-xs text-[var(--ink-primary)]"
        >
          <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
          <span>
            <strong className="font-semibold">Privacy Shield active:</strong>{' '}
            {analysis.piiEntities.length} identifier(s) (
            {Array.from(new Set(analysis.piiEntities.map((p) => p.label))).join(', ')}) masked
            locally.
          </span>
        </div>
      )}

      {/* Readable Source Document Body (DM Sans 14.5px prose, mono only on PII mask tokens) */}
      <div
        ref={containerRef}
        data-testid="annotated-document-body"
        className="max-h-[540px] overflow-y-auto px-5 py-5"
      >
        {viewMode === 'scan' && analysis.sourcePreviewUrl ? (
          <div className="space-y-3">
            <p className="text-xs text-[var(--ink-secondary)]">
              Original document scan
              {analysis.telemetry.ocrConfidence
                ? ` · Tesseract LSTM OCR (${analysis.telemetry.ocrConfidence}% confidence in ${analysis.telemetry.ocrMs} ms)`
                : ''}
            </p>
            <img
              src={analysis.sourcePreviewUrl}
              alt="Uploaded document scan preview"
              className="w-full rounded-[var(--radius-inner)] border border-[var(--border-hairline)]"
            />
          </div>
        ) : (
          <div className="doc-prose whitespace-pre-wrap text-[var(--ink-primary)]">
            {segments.map((seg) => {
              if (seg.isPii) {
                return (
                  <span
                    key={seg.key}
                    title={`Masked ${seg.piiLabel}`}
                    className="pii-mask-token"
                  >
                    {seg.text}
                  </span>
                );
              }
              if (seg.flag) {
                const isActive = seg.flag.id === activeFlagId;
                return (
                  <button
                    key={seg.key}
                    type="button"
                    data-flag-id={seg.flag.id}
                    onClick={() => onSelectFlag(seg.flag!.id)}
                    title={`${seg.flag.title} — click to inspect`}
                    className={`doc-prose inline text-left text-[var(--ink-primary)] ${highlightClass(
                      seg.flag.severity
                    )} ${isActive ? 'doc-highlight-active' : ''}`}
                  >
                    {seg.text}
                  </button>
                );
              }
              return <span key={seg.key}>{seg.text}</span>;
            })}
          </div>
        )}
      </div>

      {/* Interruptible CSS Grid On-Device AI Telemetry Accordion */}
      <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-4 py-2.5">
        <button
          type="button"
          aria-expanded={showTelemetry}
          aria-controls="telemetry-panel"
          onClick={() => setShowTelemetry((v) => !v)}
          data-testid="telemetry-toggle"
          className="flex w-full items-center justify-between py-0.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <span className="inline-flex items-center gap-1.5">
            <Cpu className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            <span>
              On-Device AI Audit Trace (
              {analysis.telemetry.engineMode === 'on-device-neural'
                ? 'Transformers.js Neural'
                : 'Local Hybrid'}
              )
            </span>
          </span>
          <ChevronDown
            className="h-3.5 w-3.5 shrink-0"
            aria-hidden="true"
            style={{
              transform: showTelemetry ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 200ms var(--ease-out)',
            }}
          />
        </button>

        <div id="telemetry-panel" className="accordion-grid" data-open={showTelemetry}>
          <div className="accordion-inner">
            <dl
              data-testid="telemetry-details"
              className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[var(--border-hairline)] pt-2.5 text-[11px] sm:grid-cols-3"
            >
              <div className="min-w-0">
                <dt className="text-[var(--ink-muted)]">Embeddings model</dt>
                <dd
                  title={analysis.telemetry.embeddingModel}
                  className="type-code truncate font-medium text-[var(--ink-primary)]"
                >
                  {analysis.telemetry.embeddingModel}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[var(--ink-muted)]">Zero-shot NLI</dt>
                <dd
                  title={analysis.telemetry.nliModel}
                  className="type-code truncate font-medium text-[var(--ink-primary)]"
                >
                  {analysis.telemetry.nliModel}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--ink-muted)]">Vectors computed</dt>
                <dd className="type-code font-medium text-[var(--ink-primary)]">
                  {analysis.telemetry.clausesEmbedded} × {analysis.telemetry.embeddingDims}d
                </dd>
              </div>
              <div>
                <dt className="text-[var(--ink-muted)]">NLI verifications</dt>
                <dd className="tabular-nums font-medium text-[var(--ink-primary)]">
                  {analysis.telemetry.nliInferences} clauses
                </dd>
              </div>
              <div>
                <dt className="text-[var(--ink-muted)]">Inference time</dt>
                <dd className="type-code font-medium text-[var(--ink-primary)]">
                  {(analysis.telemetry.totalAnalysisMs / 1000).toFixed(2)}s (
                  {analysis.telemetry.deviceBackend})
                </dd>
              </div>
              <div>
                <dt className="text-[var(--ink-muted)]">Data uploaded</dt>
                <dd className="type-code font-semibold text-[var(--accent)]">
                  {analysis.telemetry.networkBytesUploaded} bytes
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
