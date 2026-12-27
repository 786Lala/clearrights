import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Cpu, Eye, FileImage, FileText, ShieldCheck } from 'lucide-react';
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
      // Only emit the mask token once at the start of the PII span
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
      className="no-print flex flex-col rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            <h2 className="truncate text-base font-semibold text-[var(--ink-primary)]">
              {analysis.title}
            </h2>
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-[var(--ink-secondary)]">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-xs bg-[#DC2626]" aria-hidden="true" />
              Critical
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-xs bg-[#D97706]" aria-hidden="true" />
              Caution
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-xs bg-[#15803D]" aria-hidden="true" />
              Protected Right
            </span>
          </div>
        </div>

        {analysis.sourcePreviewUrl && (
          <div className="inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('annotated')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium ${
                viewMode === 'annotated'
                  ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Annotated Text
            </button>
            <button
              type="button"
              onClick={() => setViewMode('scan')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium ${
                viewMode === 'scan'
                  ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              <FileImage className="h-3.5 w-3.5" aria-hidden="true" />
              Original Scan
            </button>
          </div>
        )}
      </div>

      {/* PII Banner when Shield is Active */}
      {piiMasked && analysis.piiEntities.length > 0 && (
        <div
          data-testid="pii-banner"
          className="flex items-center gap-2 border-b border-[var(--accent-border)] bg-[var(--accent-tint)] px-4 py-2 text-xs text-[var(--accent)]"
        >
          <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            <strong>Privacy Shield active:</strong> {analysis.piiEntities.length} personal
            identifier(s) (
            {Array.from(new Set(analysis.piiEntities.map((p) => p.label))).join(', ')}) masked
            locally.
          </span>
        </div>
      )}

      {/* Document Body */}
      <div
        ref={containerRef}
        data-testid="annotated-document-body"
        className="max-h-[540px] overflow-y-auto px-5 py-5"
      >
        {viewMode === 'scan' && analysis.sourcePreviewUrl ? (
          <div className="space-y-3">
            <p className="text-xs text-[var(--ink-secondary)]">
              Original uploaded document preview
              {analysis.telemetry.ocrConfidence
                ? ` · Extracted via Tesseract LSTM OCR (${analysis.telemetry.ocrConfidence}% confidence in ${analysis.telemetry.ocrMs} ms)`
                : ''}
            </p>
            <img
              src={analysis.sourcePreviewUrl}
              alt="Uploaded document scan preview"
              className="w-full rounded border border-[var(--border-hairline)]"
            />
          </div>
        ) : (
          <div className="whitespace-pre-wrap font-mono-tabular text-[13px] leading-[1.75] text-[var(--ink-primary)]">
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
                    className={`inline text-left font-mono-tabular text-[13px] leading-[1.75] text-[var(--ink-primary)] ${highlightClass(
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

      {/* Collapsible On-Device AI Telemetry Footer */}
      <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-4 py-2.5">
        <button
          type="button"
          onClick={() => setShowTelemetry((v) => !v)}
          data-testid="telemetry-toggle"
          className="flex w-full items-center justify-between text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <span className="inline-flex items-center gap-1.5">
            <Cpu className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            <span>
              On-Device AI Audit Trace ({analysis.telemetry.engineMode === 'on-device-neural' ? 'Transformers.js Neural' : 'Local Hybrid'})
            </span>
          </span>
          {showTelemetry ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>

        {showTelemetry && (
          <dl
            data-testid="telemetry-details"
            className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-[var(--border-hairline)] pt-2.5 font-mono-tabular text-[11px] sm:grid-cols-3"
          >
            <div>
              <dt className="text-[var(--ink-muted)]">Embeddings Model</dt>
              <dd className="truncate font-medium text-[var(--ink-primary)]">
                {analysis.telemetry.embeddingModel}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--ink-muted)]">Zero-Shot NLI</dt>
              <dd className="truncate font-medium text-[var(--ink-primary)]">
                {analysis.telemetry.nliModel}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--ink-muted)]">Vectors Computed</dt>
              <dd className="font-medium text-[var(--ink-primary)]">
                {analysis.telemetry.clausesEmbedded} × {analysis.telemetry.embeddingDims}d
              </dd>
            </div>
            <div>
              <dt className="text-[var(--ink-muted)]">NLI Verifications</dt>
              <dd className="font-medium text-[var(--ink-primary)]">
                {analysis.telemetry.nliInferences} clauses
              </dd>
            </div>
            <div>
              <dt className="text-[var(--ink-muted)]">Inference Time</dt>
              <dd className="font-medium text-[var(--ink-primary)]">
                {(analysis.telemetry.totalAnalysisMs / 1000).toFixed(2)}s ({analysis.telemetry.deviceBackend})
              </dd>
            </div>
            <div>
              <dt className="text-[var(--ink-muted)]">Data Uploaded</dt>
              <dd className="font-semibold text-[var(--accent)]">
                {analysis.telemetry.networkBytesUploaded} bytes
              </dd>
            </div>
          </dl>
        )}
      </div>
    </section>
  );
}
