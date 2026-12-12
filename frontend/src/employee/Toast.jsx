import { useEffect } from "react";
import { CheckCircle2, X } from "lucide-react";

export const TOAST_CSS = `
  .ep-toast-region { position: fixed; right: 20px; bottom: 20px; z-index: 60; display: grid; gap: 10px; width: min(380px, calc(100vw - 32px)); pointer-events: none; }
  @media (max-width: 640px) { .ep-toast-region { right: 16px; bottom: 16px; } }
  .ep-toast {
    display: flex; align-items: flex-start; gap: 12px; padding: 14px 14px 14px 16px;
    border: 1px solid var(--dh-line); border-left: 3px solid var(--dh-success); border-radius: var(--dh-radius);
    background: #fff; box-shadow: 0 12px 32px -16px rgba(15, 37, 64, 0.35); pointer-events: auto;
    animation: ep-toast-in 0.25s var(--dh-ease-out) both;
  }
  .ep-toast > svg { flex-shrink: 0; margin-top: 1px; color: var(--dh-success); }
  .ep-toast-text { flex: 1; min-width: 0; font-size: 14px; line-height: 1.45; color: var(--dh-ink-2); }
  .ep-toast-text strong { display: block; font-size: 14.5px; color: var(--dh-ink); }
  .ep-toast-text span { display: block; overflow-wrap: anywhere; }
  .ep-toast-close { display: grid; place-items: center; flex-shrink: 0; width: 28px; height: 28px; margin: -4px -4px 0 0; border: 0; border-radius: 6px; background: none; color: var(--dh-muted); cursor: pointer; }
  .ep-toast-close:hover { background: var(--dh-paper); color: var(--dh-ink); }
  @keyframes ep-toast-in { from { opacity: 0; transform: translateY(8px); } }
  @media (prefers-reduced-motion: reduce) { .ep-toast { animation: none; } }
`;

/**
 * One temporary notification (bottom-right). It dismisses itself after `duration` ms, or
 * when closed. `toast` is { id, title, detail }; a new id restarts the timer.
 */
export default function Toast({ toast, onDismiss, duration = 3500 }) {
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(onDismiss, duration);
    return () => clearTimeout(t);
  }, [toast, onDismiss, duration]);

  return (
    <div className="ep-toast-region" role="status" aria-live="polite">
      {toast && (
        <div key={toast.id} className="ep-toast" data-testid="ep-toast">
          <CheckCircle2 size={18} aria-hidden="true" />
          <p className="ep-toast-text" style={{ margin: 0 }}>
            <strong>{toast.title}</strong>
            {toast.detail && <span>{toast.detail}</span>}
          </p>
          <button type="button" className="ep-toast-close" onClick={onDismiss} aria-label="Dismiss notification">
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
