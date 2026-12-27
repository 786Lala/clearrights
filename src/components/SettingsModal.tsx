import { useState } from 'react';
import { CheckCircle2, Cpu, KeyRound, Lock, ShieldCheck, X } from 'lucide-react';
import { testByokConnection } from '../ai/byokClient';
import type { ByokConfig, ModelTelemetry } from '../types/analysis';

interface SettingsModalProps {
  open: boolean;
  byok: ByokConfig;
  telemetry?: ModelTelemetry;
  onChangeByok: (next: ByokConfig) => void;
  onClose: () => void;
}

export function SettingsModal({
  open,
  byok,
  telemetry,
  onChangeByok,
  onClose,
}: SettingsModalProps) {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);

  if (!open) return null;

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
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
    >
      <div className="w-full max-w-xl rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-md">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-4">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
            <h2
              id="settings-modal-title"
              className="font-serif-editorial text-xl font-semibold text-[var(--ink-primary)]"
            >
              AI Engine & Privacy Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          {/* Local On-Device Models Status */}
          <div className="rounded-md border border-[var(--accent-border)] bg-[var(--accent-tint)]/55 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>Default Engine: 100% On-Device Browser AI</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
              ClearRights works out of the box with no API key. All OCR, PII masking, dense clause
              embeddings, and zero-shot risk verification run locally inside browser Web Workers.
            </p>
            <ul className="mt-3 space-y-1 font-mono-tabular text-[11px] text-[var(--ink-primary)]">
              <li>• Semantic Embeddings: {telemetry?.embeddingModel ?? 'Xenova/all-MiniLM-L6-v2 (q8 ONNX)'}</li>
              <li>• Zero-Shot Risk NLI: {telemetry?.nliModel ?? 'Xenova/nli-deberta-v3-xsmall (q8 ONNX)'}</li>
              <li>• OCR Engine: Tesseract.js LSTM (WASM) + PDF.js</li>
              <li>• Neural Translation: Xenova/opus-mt-en-* (Lazy-loaded ONNX)</li>
            </ul>
          </div>

          {/* Optional BYOK Escalation */}
          <div className="space-y-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-4">
            <div className="flex items-center justify-between gap-3">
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
                Enable Cloud Escalation
              </label>
            </div>

            <p className="text-xs text-[var(--ink-secondary)]">
              Optionally connect your own Google Gemini or OpenAI key for custom conversational Q&A,
              dispute letter polish, and extended translation. Keys stay strictly in browser{' '}
              <code className="font-mono-tabular">sessionStorage</code> and clear when you close the
              tab.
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
                  className="mt-1 h-9 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--ink-primary)]"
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
                  API Key (session-only)
                </label>
                <input
                  id="byok-key"
                  type="password"
                  value={byok.apiKey}
                  onChange={(e) => onChangeByok({ ...byok, apiKey: e.target.value })}
                  placeholder={byok.provider === 'gemini' ? 'AIza...' : 'sk-...'}
                  className="mt-1 h-9 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 font-mono-tabular text-xs text-[var(--ink-primary)]"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--ink-primary)]">
              <input
                type="checkbox"
                checked={byok.redactPiiBeforeSend}
                onChange={(e) =>
                  onChangeByok({ ...byok, redactPiiBeforeSend: e.target.checked })
                }
                className="h-3.5 w-3.5 accent-[var(--accent)]"
              />
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
              <span>Automatically redact SSNs, account numbers, phones & emails before any BYOK call</span>
            </label>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                disabled={testing || !byok.apiKey.trim()}
                onClick={handleTest}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50"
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
          </div>
        </div>

        <div className="flex justify-end border-t border-[var(--border-hairline)] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center rounded-md bg-[var(--accent)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
