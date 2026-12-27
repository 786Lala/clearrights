import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import { testByokConnection } from '../ai/byokClient';
import type { ByokConfig, ModelTelemetry } from '../types/analysis';

interface SettingsModalProps {
  open: boolean;
  byok: ByokConfig;
  telemetry?: ModelTelemetry;
  returnFocusRef?: RefObject<HTMLButtonElement | null>;
  onChangeByok: (next: ByokConfig) => void;
  onClose: () => void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function SettingsModal({
  open,
  byok,
  telemetry,
  returnFocusRef,
  onChangeByok,
  onClose,
}: SettingsModalProps) {
  const [rendered, setRendered] = useState(open);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  // Mount immediately when opening; keep mounted 160ms on close for exit animation
  useEffect(() => {
    if (open) {
      setRendered(true);
      wasOpenRef.current = true;
      return;
    }
    const timer = window.setTimeout(() => {
      setRendered(false);
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        returnFocusRef?.current?.focus();
      }
    }, 160);
    return () => window.clearTimeout(timer);
  }, [open, returnFocusRef]);

  // Initial focus, Escape dismiss, and WAI-ARIA Tab focus trap
  useEffect(() => {
    if (!open) return;

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 20);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key !== 'Tab' || !panelRef.current) return;
      const focusables = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      );
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!rendered) return null;

  const state = open ? 'open' : 'closed';

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const msg = await testByokConnection(byok);
      setTestResult({ ok: true, text: msg });
    } catch (err) {
      setTestResult({
        ok: false,
        text: err instanceof Error ? err.message : 'Connection check failed',
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      data-testid="settings-modal"
      data-state={state}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="modal-backdrop no-print fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div
        ref={panelRef}
        data-state={state}
        className="modal-panel w-full max-w-xl rounded-[var(--radius-outer)] border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-4">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <h2
              id="settings-modal-title"
              className="text-lg font-semibold tracking-tight text-[var(--ink-primary)]"
            >
              AI Engine & Privacy Settings
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="btn-tactile surface-hover inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] text-[var(--ink-secondary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Hairline-separated modal sections (zero nested cards) */}
        <div className="divide-y divide-[var(--border-hairline)] px-5">
          {/* Local On-Device Models Status */}
          <section className="py-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Default engine: 100% on-device browser AI</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
              ClearRights works out of the box with no API key. OCR, PII masking, clause embeddings,
              and zero-shot risk verification run locally inside isolated Web Workers.
            </p>
            <dl className="mt-3.5 grid gap-2 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-[11px] text-[var(--ink-muted)]">Semantic embeddings</dt>
                <dd className="type-code text-[11px] text-[var(--ink-primary)]">
                  {telemetry?.embeddingModel ?? 'Xenova/all-MiniLM-L6-v2'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[var(--ink-muted)]">Zero-shot risk NLI</dt>
                <dd className="type-code text-[11px] text-[var(--ink-primary)]">
                  {telemetry?.nliModel ?? 'Xenova/nli-deberta-v3-xsmall'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[var(--ink-muted)]">OCR & PDF</dt>
                <dd className="type-code text-[11px] text-[var(--ink-primary)]">
                  Tesseract.js LSTM + pdfjs-dist
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[var(--ink-muted)]">Neural translation</dt>
                <dd className="type-code text-[11px] text-[var(--ink-primary)]">
                  Xenova/opus-mt-en-* (lazy ONNX)
                </dd>
              </div>
            </dl>
          </section>

          {/* Optional BYOK Escalation */}
          <section className="space-y-3.5 py-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <span className="text-sm font-semibold text-[var(--ink-primary)]">
                  Optional Bring-Your-Own-Key (BYOK)
                </span>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ink-primary)]">
                <input
                  type="checkbox"
                  checked={byok.enabled}
                  onChange={(e) => onChangeByok({ ...byok, enabled: e.target.checked })}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                Enable cloud escalation
              </label>
            </div>

            <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              Connect your own Google Gemini or OpenAI key for conversational Q&A, custom letter
              polishing, and extended translation. Keys live strictly in browser{' '}
              <code className="type-code">sessionStorage</code> and clear when you close this tab.
            </p>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="byok-provider"
                  className="block text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Provider
                </label>
                <select
                  id="byok-provider"
                  value={byok.provider}
                  onChange={(e) =>
                    onChangeByok({ ...byok, provider: e.target.value as ByokConfig['provider'] })
                  }
                  className="mt-1 h-9 w-full rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--ink-primary)]"
                >
                  <option value="gemini">Google Gemini</option>
                  <option value="openai">OpenAI (GPT-4o-mini)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="byok-key"
                  className="block text-xs font-medium text-[var(--ink-secondary)]"
                >
                  API key (session-only)
                </label>
                <div className="relative mt-1 flex items-center">
                  <input
                    id="byok-key"
                    type={showKey ? 'text' : 'password'}
                    autoComplete="off"
                    value={byok.apiKey}
                    onChange={(e) => onChangeByok({ ...byok, apiKey: e.target.value })}
                    placeholder={byok.provider === 'gemini' ? 'AIza...' : 'sk-...'}
                    className="type-code h-9 w-full rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] pl-3 pr-9 text-xs text-[var(--ink-primary)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((v) => !v)}
                    aria-label={showKey ? 'Hide API key' : 'Show API key'}
                    className="surface-hover absolute right-1 inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-inner)] text-[var(--ink-secondary)]"
                  >
                    {showKey ? (
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--ink-primary)]">
              <input
                type="checkbox"
                checked={byok.redactPiiBeforeSend}
                onChange={(e) =>
                  onChangeByok({ ...byok, redactPiiBeforeSend: e.target.checked })
                }
                className="h-4 w-4 accent-[var(--accent)]"
              />
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
              <span>
                Automatically redact SSNs, account numbers, phones & emails before any BYOK call
              </span>
            </label>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                disabled={testing || !byok.apiKey.trim()}
                onClick={handleTest}
                className="btn-tactile btn-outline-hover inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--ink-primary)] disabled:opacity-50"
              >
                {testing ? 'Testing...' : 'Verify API Key'}
              </button>

              {testResult && (
                <span
                  className={`inline-flex items-center gap-1 text-xs font-medium ${
                    testResult.ok ? 'text-[var(--accent)]' : 'text-[var(--critical-ink)]'
                  }`}
                >
                  {testResult.ok && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                  {testResult.text}
                </span>
              )}
            </div>
          </section>
        </div>

        <div className="flex justify-end border-t border-[var(--border-hairline)] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="btn-tactile btn-primary-hover inline-flex h-9 items-center rounded-[var(--radius-control)] bg-[var(--accent)] px-4 text-xs font-semibold text-white"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
