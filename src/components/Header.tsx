import {
  FilePlus2,
  Globe,
  Lock,
  Scale,
  Settings2,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';
import {
  SUPPORTED_LANGUAGES,
  type ByokConfig,
  type LanguageCode,
  type ModelTelemetry,
} from '../types/analysis';

interface HeaderProps {
  hasAnalysis: boolean;
  telemetry?: ModelTelemetry;
  language: LanguageCode;
  isTranslating: boolean;
  piiMasked: boolean;
  piiCount: number;
  byok: ByokConfig;
  onLanguageChange: (lang: LanguageCode) => void;
  onTogglePii: () => void;
  onOpenSettings: () => void;
  onNewDocument: () => void;
}

export function Header({
  hasAnalysis,
  telemetry,
  language,
  isTranslating,
  piiMasked,
  piiCount,
  byok,
  onLanguageChange,
  onTogglePii,
  onOpenSettings,
  onNewDocument,
}: HeaderProps) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onNewDocument}
            className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-85"
            aria-label="ClearRights home"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-[var(--accent)] text-white">
              <Scale className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="font-serif-editorial text-xl font-semibold leading-none tracking-tight text-[var(--ink-primary)]">
                ClearRights
              </div>
              <div className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                Private On-Device Document Defender
              </div>
            </div>
          </button>

          <div
            className="hidden items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--ink-secondary)] md:flex"
            data-testid="privacy-status-pill"
          >
            <Lock className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            {byok.enabled && byok.apiKey ? (
              <span>
                On-Device + {byok.provider.toUpperCase()} BYOK
                {byok.redactPiiBeforeSend ? ' (PII Redacted)' : ''}
              </span>
            ) : telemetry ? (
              <span className="font-mono-tabular">
                On-Device AI · {telemetry.networkBytesUploaded} B uploaded
              </span>
            ) : (
              <span>100% On-Device · Zero Server Uploads</span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasAnalysis && (
            <>
              <button
                type="button"
                onClick={onTogglePii}
                data-testid="pii-toggle-btn"
                className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors ${
                  piiMasked
                    ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {piiMasked ? (
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  PII Shield {piiMasked ? 'On' : 'Off'}
                  {piiCount > 0 ? ` (${piiCount})` : ''}
                </span>
              </button>

              <div className="relative flex items-center">
                <Globe
                  className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--ink-secondary)]"
                  aria-hidden="true"
                />
                <label htmlFor="language-select" className="sr-only">
                  Output language
                </label>
                <select
                  id="language-select"
                  data-testid="language-select"
                  value={language}
                  disabled={isTranslating}
                  onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
                  className="h-9 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-8 pr-3 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--border-strong)] disabled:opacity-60"
                >
                  {SUPPORTED_LANGUAGES.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.nativeLabel} ({opt.label})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={onNewDocument}
                data-testid="new-document-btn"
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
              >
                <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New Document</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            data-testid="settings-btn"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>AI Engine</span>
          </button>
        </div>
      </div>
    </header>
  );
}
