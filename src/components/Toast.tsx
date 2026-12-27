import { Check, X } from 'lucide-react';

interface ToastProps {
  message: string | null;
  onDismiss: () => void;
}

export function Toast({ message, onDismiss }: ToastProps) {
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="no-print pointer-events-none fixed right-4 bottom-4 z-50 flex max-w-sm justify-end sm:right-6 sm:bottom-6"
    >
      {message && (
        <div
          role="status"
          data-testid="toast-notification"
          className="toast-panel pointer-events-auto flex items-center gap-2.5 rounded-[var(--radius-control)] bg-[var(--ink-primary)] px-3.5 py-2.5 text-xs font-medium text-[var(--bg-canvas)]"
        >
          <Check className="h-4 w-4 shrink-0 text-[#4ADE80]" aria-hidden="true" />
          <span className="leading-snug">{message}</span>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="btn-tactile ml-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--radius-inner)] text-[var(--bg-canvas)]/70 hover:text-[var(--bg-canvas)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
