import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, Inbox, Loader2, X } from "lucide-react";

export function Spinner({ className = "size-4" }) {
  return <Loader2 className={`${className} animate-spin`} aria-hidden="true" />;
}

export function Button({ variant = "primary", size, loading, children, className = "", ...props }) {
  return (
    <button
      type="button"
      className={`btn btn-${variant} ${size === "sm" ? "btn-sm" : ""} ${className}`}
      disabled={loading || props.disabled}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function Field({ label, hint, error, children, required, className = "", id: idProp }) {
  const auto = useId();
  const id = idProp || auto;
  const describedBy = [hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="field-label">
          {label}
          {required && <span className="text-crisis" aria-hidden="true"> *</span>}
        </label>
      )}
      {typeof children === "function" ? children({ id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined }) : children}
      {hint && !error && (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function Toggle({ checked, onChange, label, disabled, description }) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          checked ? "bg-brand" : "bg-[#c9c4b8]"
        }`}
      >
        <span className={`inline-block size-4.5 rounded-full bg-white shadow-sm transition-transform ${checked ? "translate-x-5" : "translate-x-0.75"}`} />
      </button>
      {(label || description) && (
        <label htmlFor={id} className="cursor-pointer">
          {label && <span className="block text-[14px] font-semibold text-ink">{label}</span>}
          {description && <span className="block text-[13px] text-muted">{description}</span>}
        </label>
      )}
    </div>
  );
}

export function Panel({ title, actions, children, className = "", bodyClassName = "p-5", subtitle }) {
  return (
    <section className={`panel ${className}`}>
      {(title || actions) && (
        <header className="panel-head">
          <div>
            {title && <h2 className="panel-title">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, children, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="mb-4 grid size-11 place-items-center rounded-full bg-paper text-dove">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <p className="text-[15px] font-semibold text-ink">{title}</p>
      {children && <p className="mt-1.5 max-w-md text-[14px] text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry, compact }) {
  return (
    <div role="alert" className={`flex items-start gap-3 rounded-md border border-[#efc9c4] bg-crisis-50 text-[14px] text-crisis ${compact ? "p-3" : "p-4"}`}>
      <AlertCircle className="mt-0.5 size-4.5 shrink-0" aria-hidden="true" />
      <div className="flex-1">
        <p className="font-semibold">{error?.message || "Something went wrong."}</p>
        {onRetry && (
          <button type="button" onClick={onRetry} className="mt-1 font-semibold underline underline-offset-4">
            Try again
          </button>
        )}
      </div>
    </div>
  );
}

export function Notice({ tone = "info", icon: Icon, children, className = "" }) {
  const tones = {
    info: "bg-mist border-[#d5e1ee] text-ink-2",
    warn: "bg-warn-50 border-[#f0dcae] text-[#5c4100]",
    success: "bg-success-50 border-[#bfe0cc] text-success",
    paper: "bg-paper border-line text-ink-2",
  };
  return (
    <div className={`flex items-start gap-3 rounded-md border p-4 text-[14px] leading-relaxed ${tones[tone]} ${className}`}>
      {Icon && <Icon className="mt-0.5 size-4.5 shrink-0" aria-hidden="true" />}
      <div className="flex-1">{children}</div>
    </div>
  );
}

export function Skeleton({ className = "h-4 w-full" }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

export function LoadingBlock({ rows = 4 }) {
  return (
    <div className="space-y-3 p-5" role="status" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className={`h-4 ${i % 2 ? "w-3/4" : "w-full"}`} />
      ))}
    </div>
  );
}

export function Badge({ tone = "neutral", children, dot }) {
  const tones = {
    neutral: "bg-paper-2 text-ink-2",
    brand: "bg-mist text-brand",
    success: "bg-success-50 text-success",
    warn: "bg-warn-50 text-warn",
    danger: "bg-crisis-50 text-crisis",
    accent: "bg-accent-50 text-accent-ink",
  };
  return (
    <span className={`badge ${tones[tone]}`}>
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  );
}

export function SurveyBadge({ type }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-2">
      <span className={`size-2 rounded-full ${type === "employee" ? "bg-series-employee" : "bg-series-client"}`} aria-hidden="true" />
      {type === "employee" ? "Employee" : "Client"}
    </span>
  );
}

export function Pagination({ page, pages, total, onPage, label = "results" }) {
  if (!total) return null;
  return (
    <nav className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-[13px] text-muted" aria-label="Pagination">
      <span>
        Page {page} of {pages} · {total.toLocaleString()} {label}
      </span>
      <div className="flex gap-1.5">
        <Button variant="secondary" size="sm" onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Previous page">
          <ChevronLeft className="size-4" />
        </Button>
        <Button variant="secondary" size="sm" onClick={() => onPage(page + 1)} disabled={page >= pages} aria-label="Next page">
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </nav>
  );
}

export function Modal({ open, onClose, title, children, footer, size = "md", description }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const widths = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" };
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={`m-auto w-[calc(100%-24px)] ${widths[size]} max-h-[calc(100dvh-32px)] overflow-hidden rounded-lg border border-line bg-white p-0 text-ink-2 shadow-[0_24px_48px_-28px_rgba(15,37,64,0.45)] backdrop:bg-[#0c2440]/45`}
    >
      {open && (
        <div className="flex max-h-[calc(100dvh-32px)] flex-col">
          <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
            <div>
              <h2 className="text-[17px] font-semibold text-ink">{title}</h2>
              {description && <p className="mt-0.5 text-[13.5px] text-muted">{description}</p>}
            </div>
            <button type="button" onClick={onClose} className="btn btn-ghost btn-sm -mr-2 px-2" aria-label="Close">
              <X className="size-4.5" />
            </button>
          </header>
          <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
          {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-line bg-[#fbfaf7] px-5 py-3.5">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}

// Slide-in panel from the right for record details (native <dialog>: focus trap, Esc).
export function Drawer({ open, onClose, title, subtitle, children, footer }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="drawer m-0 ml-auto h-dvh max-h-dvh w-full max-w-xl border-0 bg-white p-0 text-ink-2 shadow-2xl sm:rounded-l-2xl"
    >
      {open && (
        <div className="flex h-full flex-col">
          <header className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
            <div className="min-w-0">
              <h2 className="truncate text-[18px] font-semibold tracking-[-0.01em] text-ink">{title}</h2>
              {subtitle && <div className="mt-1 text-[13px] text-muted">{subtitle}</div>}
            </div>
            <button type="button" onClick={onClose} className="btn btn-ghost btn-sm -mr-2 px-2" aria-label="Close">
              <X className="size-4.5" />
            </button>
          </header>
          <div className="flex-1 overflow-y-auto px-6 py-6">{children}</div>
          {footer && <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-paper px-6 py-4">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}

export function ConfirmModal({ open, onClose, onConfirm, title, children, confirmLabel = "Confirm", danger, loading }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-[14.5px] leading-relaxed">{children}</div>
    </Modal>
  );
}

// ---------------------------------------------------------------- toasts

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((message, tone = "success") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex max-w-md items-center gap-2.5 rounded-md px-4 py-3 text-[14px] font-medium text-white shadow-lg ${
              t.tone === "error" ? "bg-crisis" : "bg-night"
            }`}
          >
            {t.tone === "error" ? <AlertCircle className="size-4.5 shrink-0" /> : <CheckCircle2 className="size-4.5 shrink-0 text-[#8fd3b0]" />}
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// Simple async-data hook with loading / error / reload.
export function useAsync(fn, deps) {
  const [state, setState] = useState({ loading: true, error: null, data: null });
  const [nonce, setNonce] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    fn()
      .then((data) => alive && setState({ loading: false, error: null, data }))
      .catch((error) => alive && setState({ loading: false, error, data: null }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce]);
  return { ...state, reload: () => setNonce((n) => n + 1), setData: (data) => setState((s) => ({ ...s, data })) };
}
