import type { RefObject } from 'react';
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
  settingsButtonRef?: RefObject<HTMLButtonElement | null>;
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
  settingsButtonRef,
  onLanguageChange,
  onTogglePii,
  onOpenSettings,
  onNewDocument,
}: HeaderProps) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onNewDocument}
            className="btn-tactile flex items-center gap-2.5 text-left"
            aria-label="ClearRights home"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] bg-[var(--accent)] text-white">
              <Scale className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <div className="type-editorial text-xl font-semibold leading-none tracking-tight text-[var(--ink-primary)]">
                ClearRights
              </div>
              <div className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                On-Device Document Defender
              </div>
            </div>
          </button>

          <div
            className="hidden items-center gap-1.5 border-l border-[var(--border-hairline)] pl-4 text-xs text-[var(--ink-secondary)] md:flex"
            data-testid="privacy-status-pill"
          >
            <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            {byok.enabled && byok.apiKey ? (
              <span>
                On-Device + {byok.provider.toUpperCase()} BYOK
                {byok.redactPiiBeforeSend ? ' (PII redacted)' : ''}
              </span>
            ) : telemetry ? (
              <span className="tabular-nums">
                On-Device AI · <span className="type-code">{telemetry.networkBytesUploaded}B</span> uploaded
              </span>
            ) : (
              <span>100% On-Device · Zero server uploads</span>
            )}
          </div>
        </div>

        <nav aria-label="Document controls" className="flex flex-wrap items-center gap-2">
          {hasAnalysis && (
            <>
              <button
                type="button"
                aria-pressed={piiMasked}
                onClick={onTogglePii}
                data-testid="pii-toggle-btn"
                className={`btn-tactile inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-control)] border px-3 text-xs font-medium sm:h-9 ${
                  piiMasked
                    ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent)]'
                    : 'btn-outline-hover border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                }`}
              >
                {piiMasked ? (
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ShieldOff className="h-3.5 w-3.5 text-[var(--ink-secondary)]" aria-hidden="true" />
                )}
                <span className="tabular-nums">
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
                  className="btn-outline-hover h-10 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-8 pr-3 text-xs font-medium text-[var(--ink-primary)] disabled:opacity-55 sm:h-9"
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
                className="btn-tactile btn-outline-hover inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--ink-primary)] sm:h-9"
              >
                <FilePlus2 className="h-3.5 w-3.5 text-[var(--ink-secondary)]" aria-hidden="true" />
                <span>New Document</span>
              </button>
            </>
          )}

          <button
            ref={settingsButtonRef}
            type="button"
            onClick={onOpenSettings}
            data-testid="settings-btn"
            className="btn-tactile btn-outline-hover inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--ink-primary)] sm:h-9"
          >
            <Settings2 className="h-3.5 w-3.5 text-[var(--ink-secondary)]" aria-hidden="true" />
            <span>AI Engine</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
