import { useCallback, useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  CalendarX2,
  ChevronRight,
  Clock3,
  Eye,
  Mail,
  MailCheck,
  MessageSquareText,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Stethoscope,
  Trash2,
  X,
} from "lucide-react";
import { api, qs } from "../lib/api";
import { fmtCalendarDate, fmtInstantIn, relative, timeLeft } from "../lib/format";
import { useAuth } from "./AuthContext";
import { PageHeader } from "./AdminLayout";
import { Button, ConfirmModal, Drawer, EmptyState, ErrorState, Notice, Pagination, Skeleton, useAsync, useToast } from "../components/ui";

// Follow-up statuses. "New" = a booking request nobody has acted on yet; an enquiry is
// never treated as a confirmed appointment until staff mark it Scheduled.
const STATUS = {
  new: { label: "New", dot: "bg-indigo-500", chip: "bg-indigo-50 text-indigo-700 ring-indigo-600/15", card: "from-indigo-500 to-violet-500" },
  contacted: { label: "Contacted", dot: "bg-sky-500", chip: "bg-sky-50 text-sky-700 ring-sky-600/15", card: "from-sky-500 to-cyan-500" },
  scheduled: { label: "Scheduled", dot: "bg-amber-500", chip: "bg-amber-50 text-amber-800 ring-amber-600/20", card: "from-amber-400 to-orange-500" },
  completed: { label: "Completed", dot: "bg-emerald-500", chip: "bg-emerald-50 text-emerald-700 ring-emerald-600/15", card: "from-emerald-500 to-teal-500" },
  cancelled: { label: "Cancelled", dot: "bg-slate-400", chip: "bg-slate-100 text-slate-600 ring-slate-500/15", card: "from-slate-400 to-slate-600" },
};
const ORDER = ["new", "contacted", "scheduled", "completed", "cancelled"];

// Customer confirmation email (sent after the enquiry is saved).
const EMAIL = {
  sent: { label: "Sent", chip: "bg-emerald-50 text-emerald-700 ring-emerald-600/15", dot: "bg-emerald-500", hint: "The confirmation email was accepted by the email provider." },
  pending: { label: "Pending", chip: "bg-amber-50 text-amber-800 ring-amber-600/20", dot: "bg-amber-500", hint: "Not sent yet. The server retries automatically." },
  sending: { label: "Sending", chip: "bg-sky-50 text-sky-700 ring-sky-600/15", dot: "bg-sky-500", hint: "A send is in progress." },
  failed: { label: "Failed", chip: "bg-rose-50 text-rose-700 ring-rose-600/15", dot: "bg-rose-500", hint: "The email provider rejected the email or couldn't be reached." },
  skipped: { label: "Not sent", chip: "bg-slate-100 text-slate-600 ring-slate-500/15", dot: "bg-slate-400", hint: "Email delivery is turned off on this server, so nothing was sent." },
  not_tracked: { label: "Not tracked", chip: "bg-slate-100 text-slate-500 ring-slate-500/10", dot: "bg-slate-300", hint: "Received before email tracking was added." },
  held: { label: "Held", chip: "bg-violet-50 text-violet-700 ring-violet-600/15", dot: "bg-violet-500", hint: "Not sent because the enquiry is in Spam or waiting for review. Marking it Not spam sends it." },
};
const SPAM_SOURCE = { auto: "Flagged automatically by the website's spam checks", admin: "Marked by an admin" };
const RETRYABLE = new Set(["failed", "skipped", "pending"]);
const TIME_LABEL = { morning: "Morning", afternoon: "Afternoon", evening: "Evening" };
const SOURCE_LABEL = { book_appointment: "Book an Appointment page", website_enquiry: "Home page enquiry form" };
const DEFAULT_TZ = "America/New_York";
const REFRESH_MS = 60_000;

function StatusBadge({ status }) {
  const s = STATUS[status] || STATUS.new;
  return (
    <span className={`badge ${s.chip}`}>
      <span className={`size-1.5 rounded-full ${s.dot}`} aria-hidden="true" />
      {s.label}
    </span>
  );
}

function EmailBadge({ email }) {
  const e = EMAIL[email?.status] || EMAIL.not_tracked;
  return (
    <span className={`badge ${e.chip}`} title={e.hint}>
      <span className={`size-1.5 rounded-full ${e.dot}`} aria-hidden="true" />
      <span className="sr-only">Confirmation email: </span>
      {e.label}
    </span>
  );
}

// "Dec 12, 2026" / "2:13 PM EST" on two lines (keeps the tables narrow).
function Instant({ value, tz, sub }) {
  const full = fmtInstantIn(value, tz);
  const cut = full.lastIndexOf(", ");
  return (
    <>
      <span className="block text-ink">{cut > 0 ? full.slice(0, cut) : full}</span>
      <span className="block text-muted">{cut > 0 ? full.slice(cut + 2) : ""}{sub ? ` · ${sub}` : ""}</span>
    </>
  );
}

const requested = (a) => (a.preferredDate ? `${fmtCalendarDate(a.preferredDate)}${a.preferredTime ? ` · ${TIME_LABEL[a.preferredTime] || a.preferredTime}` : ""}` : "Not given");
const EMPTY = { q: "", status: "", service: "", from: "", to: "", flag: "" };

function ReviewBadge() {
  return (
    <span className="badge bg-amber-50 text-amber-800 ring-amber-600/20" title="Possible spam: the website's checks weren't sure. Review it, then mark it Not spam or Spam.">
      <ShieldQuestion className="size-3" aria-hidden="true" /> Needs review
    </span>
  );
}
function SpamBadge() {
  return (
    <span className="badge bg-rose-50 text-rose-700 ring-rose-600/15">
      <ShieldAlert className="size-3" aria-hidden="true" /> Spam
    </span>
  );
}
function SourceBadge({ source }) {
  return <span className={`badge ${source === "admin" ? "bg-sky-50 text-sky-700 ring-sky-600/15" : "bg-slate-100 text-slate-600 ring-slate-500/15"}`}>{source === "admin" ? "Admin" : "Automatic"}</span>;
}

// "Not spam": back to Active Inquiries; a held confirmation email is sent then (once).
async function markNotSpam(id, toast) {
  const res = await api.post(`/admin/appointments/${id}/not-spam`);
  const s = res?.confirmationEmail?.status;
  toast(
    s === "sent"
      ? "Moved to Active Inquiries. The confirmation email was sent."
      : s === "skipped"
        ? "Moved to Active Inquiries. Email delivery is turned off on this server, so no email was sent."
        : s === "failed"
          ? "Moved to Active Inquiries. The confirmation email couldn't be sent; you can retry it from the enquiry."
          : "Moved to Active Inquiries."
  );
}

function MarkSpam({ target, onClose, onDone }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  async function run() {
    setBusy(true);
    try {
      await api.post(`/admin/appointments/${target.id}/spam`, { note: note.trim() });
      toast("Moved to Spam. Nothing was deleted; you can mark it Not spam at any time.");
      onDone();
    } catch (err) {
      toast(err.message, "error");
      setBusy(false);
    }
  }
  return (
    <ConfirmModal open onClose={onClose} onConfirm={run} title="Mark this enquiry as spam?" confirmLabel="Mark as spam" danger loading={busy}>
      <p>
        <b>{target.name}</b>'s enquiry moves to the Spam section with all its details. Nothing is deleted, and a confirmation email that hasn't been sent yet won't be sent.
      </p>
      <label className="mt-4 block">
        <span className="field-label">Reason (optional)</span>
        <input className="input" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. advertising, not a real request" />
      </label>
    </ConfirmModal>
  );
}

// Delete permanently: two confirmations (and the server asks for the admin's password).
function PermanentDelete({ target, onClose, onDone }) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  async function run() {
    setBusy(true);
    try {
      await api.del(`/admin/appointments/${target.id}/permanent`);
      toast("Enquiry deleted permanently.");
      onDone();
    } catch (err) {
      toast(err.message, "error");
      setBusy(false);
    }
  }
  return step === 1 ? (
    <ConfirmModal open onClose={onClose} onConfirm={() => setStep(2)} title="Delete permanently?" confirmLabel="Continue" danger>
      <p>
        <b>{target.name}</b>'s enquiry will be removed from Trash and the database. It can't be restored afterwards.
      </p>
    </ConfirmModal>
  ) : (
    <ConfirmModal open onClose={onClose} onConfirm={run} title="Are you sure?" confirmLabel="Delete forever" danger loading={busy}>
      <p>This is your final confirmation. You may be asked for your password.</p>
    </ConfirmModal>
  );
}

function MoveToTrash({ target, onClose, onDone }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  async function run() {
    setBusy(true);
    try {
      await api.del(`/admin/appointments/${target.id}`);
      toast("Moved to Trash. It will be deleted permanently in 7 days unless restored.");
      onDone();
    } catch (err) {
      toast(err.message, "error");
      setBusy(false);
    }
  }
  return (
    <ConfirmModal open onClose={onClose} onConfirm={run} title="Move this enquiry to Trash?" confirmLabel="Move to Trash" danger loading={busy}>
      <p>
        <b>{target.name}</b>'s enquiry will be moved to Trash. You can restore it within 7 days; after that it is deleted permanently.
      </p>
    </ConfirmModal>
  );
}

function Detail({ id, timeZone, onClose, onChanged, onDelete, onPurge, onSpam }) {
  const { can } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => api.get(`/admin/appointments/${id}`), [id]);
  const [saving, setSaving] = useState(null);
  const a = data?.appointment;
  const tz = data?.timeZone || timeZone;
  // Managers: status changes only. Spam, Trash and email retries need their own permissions.
  const manage = can("appointments:manage");
  const canSpam = can("appointments:spam");
  const canTrash = can("appointments:trash");
  const canEmail = can("appointments:email");
  const inTrash = !!a?.deletedAt;

  async function act(key, fn, ok) {
    setSaving(key);
    try {
      const res = await fn();
      toast(typeof ok === "function" ? ok(res) : ok);
      reload();
      onChanged();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setSaving(null);
    }
  }
  const setStatus = (status) => act(status, () => api.patch(`/admin/appointments/${id}/status`, { status }), `Marked as ${STATUS[status].label.toLowerCase()}.`);
  const retry = () =>
    act("email", () => api.post(`/admin/appointments/${id}/confirmation-email`), (res) => {
      const s = res?.confirmationEmail?.status;
      return s === "sent" ? "Confirmation email sent." : s === "skipped" ? "Email delivery is turned off on this server; nothing was sent." : "The email couldn't be sent. See the error below.";
    });
  const restore = () => act("restore", () => api.post(`/admin/appointments/${id}/restore`), "Enquiry restored.");
  const notSpam = async () => {
    setSaving("notspam");
    try {
      await markNotSpam(id, toast);
      reload();
      onChanged();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setSaving(null);
    }
  };

  const email = a?.confirmationEmail;
  const footer = !a
    ? null
    : inTrash
      ? canTrash && (
          <>
            <Button variant="danger" onClick={() => onPurge(a)}><Trash2 className="size-4" /> Delete permanently</Button>
            <Button onClick={restore} loading={saving === "restore"}><RotateCcw className="size-4" /> Restore</Button>
          </>
        )
      : (canTrash || (canSpam && a.spam?.status === "spam")) && (
          <>
            {canTrash && <Button variant="danger" onClick={() => onDelete(a)}><Trash2 className="size-4" /> Move to Trash</Button>}
            {canSpam && a.spam?.status === "spam" && <Button onClick={notSpam} loading={saving === "notspam"}><ShieldCheck className="size-4" /> Not spam</Button>}
          </>
        );
  const spam = a?.spam;
  const spamText = !spam
    ? ""
    : spam.status === "spam"
      ? "In Spam"
      : spam.status === "review"
        ? "Needs review"
        : spam.source === "admin"
          ? "Marked Not spam by an admin"
          : spam.source
            ? "Passed the spam checks"
            : "Not checked (received before spam checks were added)";

  return (
    <Drawer
      open
      onClose={onClose}
      title={a ? a.name : "Enquiry"}
      subtitle={a && <span className="flex flex-wrap items-center gap-2"><StatusBadge status={a.status} />{a.spam?.status === "spam" && <SpamBadge />}{a.spam?.status === "review" && <ReviewBadge />} <span className="text-muted">Ref. {a.reference}</span></span>}
      footer={footer}
    >
      {loading && !a && <div className="space-y-3"><Skeleton className="h-20 w-full" /><Skeleton className="h-28 w-full" /></div>}
      {error && <ErrorState error={error} onRetry={reload} />}
      {a && (
        <div className="space-y-6 text-[14px]">
          {inTrash && (
            <Notice tone="warn" icon={Trash2}>
              In Trash since {fmtInstantIn(a.deletedAt, tz)}. It will be deleted permanently on {fmtInstantIn(a.purgeAt, tz)} ({timeLeft(a.purgeAt)}) unless restored.
            </Notice>
          )}

          <section className="grid gap-3 sm:grid-cols-2">
            <a href={`mailto:${a.email}`} className="group flex items-center gap-3 rounded-xl border border-line p-3.5 transition-colors hover:border-indigo-200 hover:bg-indigo-50/50">
              <span className="tile size-9 bg-linear-to-br from-indigo-500 to-violet-500"><Mail className="size-4" aria-hidden="true" /></span>
              <span className="min-w-0"><span className="block text-[12px] text-muted">Email</span><span className="block truncate font-semibold text-ink group-hover:text-brand">{a.email}</span></span>
            </a>
            <a href={a.phone ? `tel:${a.phone.replace(/[^\d+]/g, "")}` : undefined} className="group flex items-center gap-3 rounded-xl border border-line p-3.5 transition-colors hover:border-emerald-200 hover:bg-emerald-50/50">
              <span className="tile size-9 bg-linear-to-br from-emerald-500 to-teal-500"><Phone className="size-4" aria-hidden="true" /></span>
              <span className="min-w-0"><span className="block text-[12px] text-muted">Phone</span><span className="block truncate font-semibold text-ink group-hover:text-emerald-700">{a.phone || "—"}</span></span>
            </a>
          </section>

          <dl className="grid gap-x-6 gap-y-4 rounded-xl bg-paper p-4 sm:grid-cols-2">
            <div><dt className="flex items-center gap-1.5 text-[12px] font-medium text-muted"><Stethoscope className="size-3.5" aria-hidden="true" /> Requested service</dt><dd className="m-0 mt-1 font-semibold text-ink">{a.service || "Not specified"}</dd></div>
            <div>
              <dt className="flex items-center gap-1.5 text-[12px] font-medium text-muted"><CalendarDays className="size-3.5" aria-hidden="true" /> Requested appointment</dt>
              <dd className="m-0 mt-1 font-semibold text-ink">{a.preferredDate ? fmtCalendarDate(a.preferredDate) : "Not given"}</dd>
              <dd className="m-0 text-[12px] text-muted">{a.preferredTime ? `Preferred time: ${TIME_LABEL[a.preferredTime] || a.preferredTime}` : "No time preference"} · what the client asked for, not a confirmed time</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-[12px] font-medium text-muted"><Clock3 className="size-3.5" aria-hidden="true" /> Enquiry received</dt>
              <dd className="m-0 mt-1 text-ink">{fmtInstantIn(a.submittedAt, tz)}</dd>
              <dd className="m-0 text-[12px] text-muted">{relative(a.submittedAt)}{a.submittedAtFromId ? " · from the record's creation time" : ""}</dd>
            </div>
            <div><dt className="text-[12px] font-medium text-muted">Source</dt><dd className="m-0 mt-1 text-ink">{SOURCE_LABEL[a.source] || a.source}</dd></div>
            <div><dt className="text-[12px] font-medium text-muted">Status last changed</dt><dd className="m-0 mt-1 text-ink">{a.statusUpdatedAt ? fmtInstantIn(a.statusUpdatedAt, tz) : "Not yet"}</dd></div>
            {a.restoredAt && <div><dt className="text-[12px] font-medium text-muted">Restored from Trash</dt><dd className="m-0 mt-1 text-ink">{fmtInstantIn(a.restoredAt, tz)}</dd></div>}
          </dl>

          <section>
            <h3 className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-ink"><MessageSquareText className="size-4 text-muted" aria-hidden="true" /> Message</h3>
            {a.message ? <p className="whitespace-pre-line wrap-break-word rounded-xl border border-line bg-white p-4 leading-relaxed text-ink">{a.message}</p> : <p className="text-muted">No message.</p>}
          </section>

          <section className={`rounded-xl border p-4 ${spam?.status === "spam" ? "border-rose-200 bg-rose-50/40" : spam?.status === "review" ? "border-amber-200 bg-amber-50/40" : "border-line"}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-[13px] font-semibold text-ink"><ShieldAlert className="size-4 text-muted" aria-hidden="true" /> Spam check</h3>
              {spam?.status === "spam" ? <SpamBadge /> : spam?.status === "review" ? <ReviewBadge /> : <span className="badge bg-emerald-50 text-emerald-700 ring-emerald-600/15"><ShieldCheck className="size-3" aria-hidden="true" /> Not spam</span>}
            </div>
            <p className="mt-1.5 text-[12.5px] text-ink-2">
              {spamText}
              {spam?.source && <> · {SPAM_SOURCE[spam.source]}</>}
              {spam?.classifiedAt && <> · {fmtInstantIn(spam.classifiedAt, tz)}</>}
              {a.legacyImport && <> · imported from the old enquiries list</>}
            </p>
            {spam?.reasons?.length > 0 && (
              <>
                <p className="mt-2 text-[12px] font-semibold text-ink-2">{spam.status === "ok" ? "Signals found (not enough to treat it as spam):" : "Why it was flagged:"}</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[12.5px] text-ink-2">
                  {spam.reasons.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </>
            )}
            {canSpam && !inTrash && (
              <div className="mt-3 flex flex-wrap gap-2">
                {spam?.status !== "ok" && (
                  <Button size="sm" onClick={notSpam} loading={saving === "notspam"}><ShieldCheck className="size-3.5" /> Not spam · move to Active</Button>
                )}
                {spam?.status !== "spam" && (
                  <Button variant="secondary" size="sm" onClick={() => onSpam(a)}><ShieldAlert className="size-3.5" /> Mark as spam</Button>
                )}
              </div>
            )}
            {spam?.status !== "ok" && <p className="mt-2 text-[12px] text-muted">No confirmation email is sent while it's {spam?.status === "spam" ? "in Spam" : "waiting for review"}. Marking it Not spam sends it (once).</p>}
          </section>

          <section className="rounded-xl border border-line p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-[13px] font-semibold text-ink"><MailCheck className="size-4 text-muted" aria-hidden="true" /> Customer confirmation email</h3>
              <EmailBadge email={email} />
            </div>
            <p className="mt-1.5 text-[12.5px] text-muted">{(EMAIL[email?.status] || EMAIL.not_tracked).hint}</p>
            {email && email.status !== "not_tracked" && (
              <ul className="mt-2 space-y-0.5 text-[12.5px] text-ink-2">
                <li>Attempts: {email.attempts}</li>
                {email.lastAttemptAt && <li>Last attempt: {fmtInstantIn(email.lastAttemptAt, tz)}</li>}
                {email.sentAt && <li>Sent: {fmtInstantIn(email.sentAt, tz)}</li>}
                {email.error && ["failed", "pending", "sending"].includes(email.status) && <li className="text-crisis">Error: {email.error}</li>}
              </ul>
            )}
            {canEmail && !inTrash && spam?.status === "ok" && RETRYABLE.has(email?.status) && (
              <Button variant="secondary" size="sm" className="mt-3" onClick={retry} loading={saving === "email"}>
                <RefreshCw className="size-3.5" /> {email.status === "pending" ? "Send now" : "Retry email"}
              </Button>
            )}
          </section>

          {manage && !inTrash && spam?.status !== "spam" && (
            <section>
              <h3 className="mb-1 text-[13px] font-semibold text-ink">Follow-up status</h3>
              <p className="mb-3 text-[12.5px] text-muted">A booking request is an enquiry. Mark it Scheduled only after you've agreed a time with the client.</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5" role="group" aria-label="Set status">
                {ORDER.map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={!!saving}
                    aria-pressed={a.status === s}
                    onClick={() => a.status !== s && setStatus(s)}
                    className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-2 text-[13px] font-semibold transition-all active:scale-[0.97] disabled:opacity-60 ${
                      a.status === s ? `border-transparent bg-linear-to-br text-white shadow-md ${STATUS[s].card}` : "border-line bg-white text-ink-2 hover:border-line-strong hover:bg-paper"
                    }`}
                  >
                    {saving === s ? <span className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" /> : <span className={`size-1.5 rounded-full ${a.status === s ? "bg-white" : STATUS[s].dot}`} aria-hidden="true" />}
                    {STATUS[s].label}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[12px] text-muted">Opening an enquiry and changing its status are recorded in the audit log.</p>
            </section>
          )}
        </div>
      )}
    </Drawer>
  );
}

function IconAction({ label, onClick, children, danger }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`inline-flex size-9 items-center justify-center rounded-lg text-ink-2 transition-colors ${danger ? "hover:bg-crisis-50 hover:text-crisis" : "hover:bg-[#eef2ff] hover:text-brand"}`}
    >
      {children}
    </button>
  );
}

export default function Appointments() {
  const { can } = useAuth();
  const toast = useToast();
  const canSpam = can("appointments:spam");
  const canTrash = can("appointments:trash");
  const [view, setView] = useState("active");
  const [filters, setFilters] = useState(EMPTY);
  const [draftQ, setDraftQ] = useState("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);
  const [trashing, setTrashing] = useState(null);
  const [purging, setPurging] = useState(null);
  const [restoring, setRestoring] = useState(null);
  const [spamming, setSpamming] = useState(null);
  const [unspamming, setUnspamming] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(null);
  const url = `/admin/appointments${qs({ ...filters, view, page })}`;
  const { data, loading, error, reload, setData } = useAsync(() => api.get(url), [url]);
  const tz = data?.timeZone || DEFAULT_TZ;

  useEffect(() => {
    if (data) setUpdatedAt(new Date());
  }, [data]);

  // Quiet refresh: keeps the current list on screen (a failed refresh doesn't blank it).
  const urlRef = useRef(url);
  urlRef.current = url;
  const refresh = useCallback(
    async (manual) => {
      if (manual) setRefreshing(true);
      try {
        const next = await api.get(urlRef.current);
        setData(next);
      } catch (err) {
        if (manual) toast(err.message, "error");
      } finally {
        if (manual) setRefreshing(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // New website enquiries show up without reloading the page: refresh every minute while visible.
  useEffect(() => {
    const tick = () => document.visibilityState === "visible" && refresh(false);
    const t = setInterval(tick, REFRESH_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [refresh]);

  useEffect(() => {
    const t = setTimeout(() => {
      setFilters((f) => (f.q === draftQ.trim() ? f : { ...f, q: draftQ.trim() }));
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [draftQ]);

  const set = (patch) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  };
  const switchView = (v) => {
    if (v === view) return;
    setView(v);
    setPage(1);
    if (v !== "active") setFilters((f) => ({ ...f, status: "", flag: "" }));
  };
  const filtered = Object.entries(filters).some(([, v]) => v);
  const counts = data?.counts;
  const trash = view === "trash";
  const spamView = view === "spam";
  const changed = () => refresh(false);

  async function notSpam(a) {
    setUnspamming(a.id);
    try {
      await markNotSpam(a.id, toast);
      changed();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setUnspamming(null);
    }
  }

  async function restore(a) {
    setRestoring(a.id);
    try {
      await api.post(`/admin/appointments/${a.id}/restore`);
      toast("Enquiry restored.");
      changed();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setRestoring(null);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Client care"
        title="Appointment Enquiries"
        description={`Requests from the website's Book an Appointment page and home-page enquiry form. Each one is an enquiry until your team confirms a time with the client.${canSpam ? " Likely spam is kept separately under Spam." : ""}`}
        actions={
          <Button variant="secondary" onClick={() => refresh(true)} loading={refreshing}>
            {!refreshing && <RefreshCw className="size-4" />} Refresh
          </Button>
        }
      />

      {view === "active" && (
        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {[["", "All enquiries", "from-slate-700 to-slate-900"], ...ORDER.map((s) => [s, STATUS[s].label, STATUS[s].card])].map(([key, label, grad]) => {
            const on = filters.status === key;
            return (
              <button
                key={key || "all"}
                type="button"
                aria-pressed={on}
                onClick={() => set({ status: key })}
                className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5 ${on ? "border-transparent text-white shadow-lg" : "border-line bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md"}`}
              >
                {on && <span className={`absolute inset-0 bg-linear-to-br ${grad}`} aria-hidden="true" />}
                {!on && <span className={`absolute inset-x-0 top-0 h-1 bg-linear-to-r ${grad}`} aria-hidden="true" />}
                <span className={`relative block text-[12.5px] font-medium ${on ? "text-white/85" : "text-muted"}`}>{label}</span>
                <span className={`relative mt-1 block text-[1.6rem] font-semibold leading-none tabular-nums ${on ? "text-white" : "text-ink"}`}>{counts ? (key ? counts[key] : counts.all) : "–"}</span>
              </button>
            );
          })}
        </div>
      )}

      <section className="panel">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 pt-3 sm:px-5">
          <div className="-mx-1 flex max-w-full gap-0.5 overflow-x-auto px-1 sm:gap-1" role="tablist" aria-label="Enquiry lists">
            {[["active", "Active", counts?.all], canSpam && ["spam", "Spam", counts?.spam], canTrash && ["trash", "Trash", counts?.trash]].filter(Boolean).map(([key, label, n]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={view === key}
                onClick={() => switchView(key)}
                className={`-mb-px flex min-h-11 shrink-0 items-center gap-1.5 border-b-2 px-2 text-[14px] sm:gap-2 sm:px-3 font-semibold transition-colors ${view === key ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink"}`}
              >
                {key === "trash" && <Trash2 className="hidden size-4 sm:block" aria-hidden="true" />}
                {key === "spam" && <ShieldAlert className="hidden size-4 sm:block" aria-hidden="true" />}
                {label}
                <span className={`rounded-full px-2 py-0.5 text-[12px] tabular-nums ${view === key ? "bg-[#eef2ff] text-brand" : "bg-paper-2 text-ink-2"}`}>{n ?? "–"}</span>
              </button>
            ))}
          </div>
          <p className="pb-2 text-[12px] text-muted" aria-live="polite">
            Times in {tz === DEFAULT_TZ ? "Eastern Time (ET)" : tz}
            {updatedAt && <> · updated {updatedAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</>}
          </p>
        </div>

        {trash && (
          <div className="border-b border-line px-4 py-3 text-[13px] text-ink-2 sm:px-5">
            Enquiries in Trash are deleted permanently 7 days after they were moved here. They aren't included in counts, filters or the dashboard.
          </div>
        )}
        {spamView && (
          <div className="border-b border-line px-4 py-3 text-[13px] text-ink-2 sm:px-5">
            Likely spam, kept here with all details until you delete it (nothing here is deleted automatically). Spam isn't included in the dashboard counts and gets no confirmation email. Use <b>Not spam</b> to move a genuine enquiry back to Active.
          </div>
        )}

        <div className="flex flex-wrap items-end gap-3 border-b border-line p-4 sm:p-5">
          <label className="relative min-w-[14rem] flex-1">
            <span className="sr-only">Search enquiries</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input className="input pl-10" placeholder="Search name, email, phone or service" value={draftQ} onChange={(e) => setDraftQ(e.target.value)} />
          </label>
          <label className="w-full sm:w-48">
            <span className="field-label">Service</span>
            <select className="input" value={filters.service} onChange={(e) => set({ service: e.target.value })}>
              <option value="">All services</option>
              {(data?.services || []).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label className="w-[calc(50%-6px)] sm:w-40">
            <span className="field-label">Received from</span>
            <input type="date" className="input" value={filters.from} max={filters.to || undefined} onChange={(e) => set({ from: e.target.value })} />
          </label>
          <label className="w-[calc(50%-6px)] sm:w-40">
            <span className="field-label">Received to</span>
            <input type="date" className="input" value={filters.to} min={filters.from || undefined} onChange={(e) => set({ to: e.target.value })} />
          </label>
          {view === "active" && (
            <button
              type="button"
              aria-pressed={filters.flag === "review"}
              onClick={() => set({ flag: filters.flag === "review" ? "" : "review" })}
              className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-3.5 text-[13.5px] font-semibold transition-colors ${filters.flag === "review" ? "border-amber-300 bg-amber-50 text-amber-800" : "border-line bg-white text-ink-2 hover:bg-paper"}`}
            >
              <ShieldQuestion className="size-4" aria-hidden="true" /> Needs review
              <span className="rounded-full bg-white/80 px-2 py-0.5 text-[12px] tabular-nums ring-1 ring-black/5">{counts?.review ?? "–"}</span>
            </button>
          )}
          {filtered && (
            <Button variant="ghost" onClick={() => { setFilters(EMPTY); setDraftQ(""); setPage(1); }}><X className="size-4" /> Clear</Button>
          )}
        </div>

        {error ? (
          <div className="p-5"><ErrorState error={error} onRetry={reload} /></div>
        ) : loading && !data ? (
          <div className="space-y-3 p-5" role="status" aria-label="Loading enquiries">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
        ) : !data.items.length ? (
          spamView ? (
            <EmptyState icon={ShieldCheck} title={filtered ? "No spam matches these filters" : "No spam"}>
              {filtered ? "Try a different search or clear the filters." : "Enquiries flagged as spam are kept here until you delete them."}
            </EmptyState>
          ) : trash ? (
            <EmptyState icon={Trash2} title={filtered ? "Nothing in Trash matches these filters" : "Trash is empty"}>
              {filtered ? "Try a different search or clear the filters." : "Deleted enquiries stay here for 7 days before they're removed permanently."}
            </EmptyState>
          ) : (
            <EmptyState icon={CalendarX2} title={filtered ? "No enquiries match these filters" : "No appointment enquiries yet"}>
              {filtered ? "Try a different search or clear the filters." : "Requests made on the website's Book an Appointment page and home-page enquiry form will appear here."}
            </EmptyState>
          )
        ) : spamView ? (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="table [&_td]:px-3 [&_th]:px-3">
                <thead>
                  <tr><th>Client</th><th>Message</th><th>Received</th><th className="whitespace-normal">Why it was flagged</th><th>Flagged by</th><th className="text-right">Actions</th></tr>
                </thead>
                <tbody>
                  {data.items.map((a) => (
                    <tr key={a.id} tabIndex={0} className="cursor-pointer" onClick={() => setOpenId(a.id)} onKeyDown={(e) => e.key === "Enter" && e.target === e.currentTarget && setOpenId(a.id)}>
                      <td className="text-[13px]"><span className="block font-semibold text-ink">{a.name}</span><span className="block text-muted">{a.email}</span><span className="block text-muted">{a.phone || "—"}</span></td>
                      <td className="max-w-56 text-[13px]"><span className="line-clamp-2 break-all text-ink-2">{a.messagePreview || <span className="text-muted">No message</span>}</span></td>
                      <td className="whitespace-nowrap text-[13px]"><Instant value={a.submittedAt} tz={tz} /></td>
                      <td className="max-w-64 text-[12.5px] text-ink-2">
                        {a.spam.reasons[0] || "—"}
                        {a.spam.reasons.length > 1 && <span className="block text-muted">+ {a.spam.reasons.length - 1} more</span>}
                      </td>
                      <td className="whitespace-nowrap text-[13px]"><SourceBadge source={a.spam.source} />{a.legacyImport && <span className="mt-1 block text-[12px] text-muted">Imported</span>}</td>
                      <td className="whitespace-nowrap text-right">
                        {canTrash ? (
                          <span className="inline-flex flex-col items-stretch gap-1.5">
                            <Button variant="secondary" size="sm" loading={unspamming === a.id} onClick={(e) => { e.stopPropagation(); notSpam(a); }}><ShieldCheck className="size-3.5" /> Not spam</Button>
                            <Button variant="danger" size="sm" onClick={(e) => { e.stopPropagation(); setTrashing(a); }}><Trash2 className="size-3.5" /> Move to Trash</Button>
                          </span>
                        ) : (
                          <ChevronRight className="inline size-4 text-line-strong" aria-hidden="true" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-line md:hidden">
              {data.items.map((a) => (
                <li key={a.id} className="px-4 py-4">
                  <button type="button" onClick={() => setOpenId(a.id)} className="block w-full text-left">
                    <span className="flex flex-wrap items-center gap-2"><span className="font-semibold text-ink">{a.name}</span><SourceBadge source={a.spam.source} /></span>
                    <span className="mt-0.5 block break-all text-[13px] text-muted">{a.messagePreview || "No message"}</span>
                    <span className="mt-1 block text-[12.5px] text-ink-2"><span className="text-muted">Received:</span> {fmtInstantIn(a.submittedAt, tz)}</span>
                    <span className="block text-[12.5px] text-ink-2"><span className="text-muted">Why:</span> {a.spam.reasons[0] || "—"}{a.spam.reasons.length > 1 ? ` (+${a.spam.reasons.length - 1})` : ""}</span>
                  </button>
                  {canTrash && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button variant="secondary" size="sm" loading={unspamming === a.id} onClick={() => notSpam(a)}><ShieldCheck className="size-3.5" /> Not spam</Button>
                      <Button variant="danger" size="sm" onClick={() => setTrashing(a)}><Trash2 className="size-3.5" /> Move to Trash</Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} label="spam enquiries" />
          </>
        ) : trash ? (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="table [&_td]:px-3 [&_th]:px-3">
                <thead>
                  <tr><th>Client</th><th className="whitespace-normal">Service · requested</th><th>Received</th><th className="whitespace-normal">Moved to Trash</th><th className="whitespace-normal">Deleted permanently in</th><th className="text-right">Actions</th></tr>
                </thead>
                <tbody>
                  {data.items.map((a) => (
                    <tr key={a.id} tabIndex={0} className="cursor-pointer" onClick={() => setOpenId(a.id)} onKeyDown={(e) => e.key === "Enter" && e.target === e.currentTarget && setOpenId(a.id)}>
                      <td><span className="flex flex-wrap items-center gap-1.5 font-semibold text-ink">{a.name}{a.spam?.status === "spam" && <SpamBadge />}</span><span className="block text-[13px] text-muted">{a.email}</span></td>
                      <td className="text-[13px]"><span className="block text-ink">{a.service || "—"}</span><span className="block text-muted">{requested(a)}</span></td>
                      <td className="whitespace-nowrap text-[13px]"><Instant value={a.submittedAt} tz={tz} /></td>
                      <td className="whitespace-nowrap text-[13px]"><Instant value={a.deletedAt} tz={tz} /></td>
                      <td className="whitespace-nowrap text-[13px]"><span className="block font-semibold text-ink">{timeLeft(a.purgeAt)}</span><span className="block text-muted">on {fmtInstantIn(a.purgeAt, tz)}</span></td>
                      <td className="whitespace-nowrap text-right">
                        {canTrash ? (
                          <span className="inline-flex flex-col items-stretch gap-1.5">
                            <Button variant="secondary" size="sm" loading={restoring === a.id} onClick={(e) => { e.stopPropagation(); restore(a); }}><RotateCcw className="size-3.5" /> Restore</Button>
                            <Button variant="danger" size="sm" onClick={(e) => { e.stopPropagation(); setPurging(a); }}><Trash2 className="size-3.5" /> Delete permanently</Button>
                          </span>
                        ) : (
                          <ChevronRight className="inline size-4 text-line-strong" aria-hidden="true" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-line md:hidden">
              {data.items.map((a) => (
                <li key={a.id} className="px-4 py-4">
                  <button type="button" onClick={() => setOpenId(a.id)} className="block w-full text-left">
                    <span className="flex flex-wrap items-center gap-1.5 font-semibold text-ink">{a.name}{a.spam?.status === "spam" && <SpamBadge />}</span>
                    <span className="mt-0.5 block text-[13px] text-muted">{a.service || "No service chosen"} · {requested(a)}</span>
                    <span className="mt-1 block text-[12.5px] text-ink-2">Received {fmtInstantIn(a.submittedAt, tz)}</span>
                    <span className="block text-[12.5px] text-ink-2">Moved to Trash {fmtInstantIn(a.deletedAt, tz)}</span>
                    <span className="block text-[12.5px] font-semibold text-crisis">{timeLeft(a.purgeAt)}</span>
                  </button>
                  {canTrash && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button variant="secondary" size="sm" loading={restoring === a.id} onClick={() => restore(a)}><RotateCcw className="size-3.5" /> Restore</Button>
                      <Button variant="danger" size="sm" onClick={() => setPurging(a)}><Trash2 className="size-3.5" /> Delete permanently</Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} label="enquiries" />
          </>
        ) : (
          <>
            {/* Desktop / tablet: table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="table [&_td]:px-2.5 [&_th]:px-2.5">
                <thead>
                  <tr><th>Client</th><th>Contact</th><th>Service</th><th>Received</th><th className="whitespace-normal">Requested appointment</th><th>Status</th><th>Email</th><th className="text-right">Actions</th></tr>
                </thead>
                <tbody>
                  {data.items.map((a) => (
                    <tr key={a.id} tabIndex={0} className="cursor-pointer" onClick={() => setOpenId(a.id)} onKeyDown={(e) => e.key === "Enter" && e.target === e.currentTarget && setOpenId(a.id)}>
                      <td><span className="font-semibold text-ink">{a.name}</span>{a.hasMessage && <MessageSquareText className="ml-1.5 inline size-3.5 text-muted" aria-label="Has a message" />}{a.spam?.status === "review" && (
                        <span className="mt-1 flex items-start gap-1 text-[11.5px] font-semibold leading-tight text-amber-700" title="Possible spam: the website's checks weren't sure. Open it to review.">
                          <ShieldQuestion className="mt-px size-3 shrink-0" aria-hidden="true" /> Needs review
                        </span>
                      )}</td>
                      <td className="text-[13px]"><span className="block">{a.email}</span><span className="block text-muted">{a.phone || "—"}</span></td>
                      <td>{a.service || <span className="text-muted">—</span>}</td>
                      <td className="whitespace-nowrap text-[13px]" title={relative(a.submittedAt)}><Instant value={a.submittedAt} tz={tz} /></td>
                      <td className="whitespace-nowrap text-[13px]">{a.preferredDate ? <><span className="block text-ink">{fmtCalendarDate(a.preferredDate)}</span><span className="block text-muted">{a.preferredTime ? TIME_LABEL[a.preferredTime] || a.preferredTime : "Any time"}</span></> : <span className="text-muted">Not given</span>}</td>
                      <td><StatusBadge status={a.status} /></td>
                      <td><EmailBadge email={a.confirmationEmail} /></td>
                      <td className="whitespace-nowrap text-right">
                        <IconAction label={`View ${a.name}'s enquiry`} onClick={() => setOpenId(a.id)}><Eye className="size-4" /></IconAction>
                        {canSpam && <IconAction danger label={`Mark ${a.name}'s enquiry as spam`} onClick={() => setSpamming(a)}><ShieldAlert className="size-4" /></IconAction>}
                        {canTrash && <IconAction danger label={`Move ${a.name}'s enquiry to Trash`} onClick={() => setTrashing(a)}><Trash2 className="size-4" /></IconAction>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Mobile: cards */}
            <ul className="divide-y divide-line md:hidden">
              {data.items.map((a) => (
                <li key={a.id} className="flex items-start gap-2 px-4 py-4">
                  <button type="button" onClick={() => setOpenId(a.id)} className="min-w-0 flex-1 text-left">
                    <span className="flex flex-wrap items-center gap-2"><span className="font-semibold text-ink">{a.name}</span><StatusBadge status={a.status} />{a.spam?.status === "review" && <ReviewBadge />}</span>
                    <span className="mt-0.5 block text-[13px] text-muted">{a.service || "No service chosen"}</span>
                    <span className="mt-1 block text-[12.5px] text-ink-2"><span className="text-muted">Requested:</span> {requested(a)}</span>
                    <span className="block text-[12.5px] text-ink-2"><span className="text-muted">Received:</span> {fmtInstantIn(a.submittedAt, tz)}</span>
                    <span className="mt-1.5 flex items-center gap-1.5 text-[12px] text-muted">Email <EmailBadge email={a.confirmationEmail} /></span>
                  </button>
                  {(canSpam || canTrash) && (
                    <span className="flex flex-col">
                      {canSpam && <IconAction danger label={`Mark ${a.name}'s enquiry as spam`} onClick={() => setSpamming(a)}><ShieldAlert className="size-4" /></IconAction>}
                      {canTrash && <IconAction danger label={`Move ${a.name}'s enquiry to Trash`} onClick={() => setTrashing(a)}><Trash2 className="size-4" /></IconAction>}
                    </span>
                  )}
                </li>
              ))}
            </ul>
            <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} label="enquiries" />
          </>
        )}
      </section>

      {openId && (
        <Detail
          id={openId}
          timeZone={tz}
          onClose={() => setOpenId(null)}
          onChanged={changed}
          onDelete={(a) => setTrashing(a)}
          onPurge={(a) => setPurging(a)}
          onSpam={(a) => setSpamming(a)}
        />
      )}
      {spamming && <MarkSpam target={spamming} onClose={() => setSpamming(null)} onDone={() => { setSpamming(null); setOpenId(null); changed(); }} />}
      {trashing && <MoveToTrash target={trashing} onClose={() => setTrashing(null)} onDone={() => { setTrashing(null); setOpenId(null); changed(); }} />}
      {purging && <PermanentDelete target={purging} onClose={() => setPurging(null)} onDone={() => { setPurging(null); setOpenId(null); changed(); }} />}
    </>
  );
}
