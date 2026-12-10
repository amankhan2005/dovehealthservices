import { useEffect, useState } from "react";
import { CalendarDays, CalendarX2, ChevronRight, Clock3, Mail, MessageSquareText, Phone, Search, Stethoscope, X } from "lucide-react";
import { api, qs } from "../lib/api";
import { fmtDate, fmtDateTime, relative } from "../lib/format";
import { useAuth } from "./AuthContext";
import { PageHeader } from "./AdminLayout";
import { Button, Drawer, EmptyState, ErrorState, Pagination, Skeleton, useAsync, useToast } from "../components/ui";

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

function StatusBadge({ status }) {
  const s = STATUS[status] || STATUS.new;
  return (
    <span className={`badge ${s.chip}`}>
      <span className={`size-1.5 rounded-full ${s.dot}`} aria-hidden="true" />
      {s.label}
    </span>
  );
}

const prettyDate = (d) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? fmtDate(`${d}T12:00:00`) : d || "—");
const EMPTY = { q: "", status: "", service: "", from: "", to: "" };

function Detail({ id, onClose, onChanged }) {
  const { can } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => api.get(`/admin/appointments/${id}`), [id]);
  const [saving, setSaving] = useState(null);
  const a = data?.appointment;

  async function setStatus(status) {
    setSaving(status);
    try {
      await api.patch(`/admin/appointments/${id}/status`, { status });
      toast(`Marked as ${STATUS[status].label.toLowerCase()}.`);
      reload();
      onChanged();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setSaving(null);
    }
  }

  return (
    <Drawer open onClose={onClose} title={a ? a.name : "Enquiry"} subtitle={a && <span className="flex flex-wrap items-center gap-2"><StatusBadge status={a.status} /> Submitted {fmtDateTime(a.submittedAt)}</span>}>
      {loading && !a && <div className="space-y-3"><Skeleton className="h-20 w-full" /><Skeleton className="h-28 w-full" /></div>}
      {error && <ErrorState error={error} onRetry={reload} />}
      {a && (
        <div className="space-y-6 text-[14px]">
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
            <div><dt className="flex items-center gap-1.5 text-[12px] font-medium text-muted"><CalendarDays className="size-3.5" aria-hidden="true" /> Preferred date</dt><dd className="m-0 mt-1 font-semibold text-ink">{prettyDate(a.preferredDate)}</dd><dd className="m-0 text-[12px] text-muted">The form doesn't ask for a time.</dd></div>
            <div><dt className="flex items-center gap-1.5 text-[12px] font-medium text-muted"><Clock3 className="size-3.5" aria-hidden="true" /> Submitted</dt><dd className="m-0 mt-1 text-ink">{fmtDateTime(a.submittedAt)} <span className="text-muted">({relative(a.submittedAt)})</span></dd></div>
            <div><dt className="text-[12px] font-medium text-muted">Status last changed</dt><dd className="m-0 mt-1 text-ink">{a.statusUpdatedAt ? fmtDateTime(a.statusUpdatedAt) : "Not yet"}</dd></div>
          </dl>

          <section>
            <h3 className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-ink"><MessageSquareText className="size-4 text-muted" aria-hidden="true" /> Message</h3>
            {a.message ? <p className="whitespace-pre-line rounded-xl border border-line bg-white p-4 leading-relaxed text-ink">{a.message}</p> : <p className="text-muted">No message.</p>}
          </section>

          {can("appointments:manage") && (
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

export default function Appointments() {
  const [filters, setFilters] = useState(EMPTY);
  const [draftQ, setDraftQ] = useState("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);
  const { data, loading, error, reload } = useAsync(() => api.get(`/admin/appointments${qs({ ...filters, page })}`), [filters, page]);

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
  const active = Object.entries(filters).some(([, v]) => v);
  const counts = data?.counts;

  return (
    <>
      <PageHeader eyebrow="Client care" title="Appointment Enquiries" description="Booking requests from the website's Book an Appointment page. Each one is an enquiry until your team confirms a time with the client." />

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

      <section className="panel">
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
            <span className="field-label">Submitted from</span>
            <input type="date" className="input" value={filters.from} max={filters.to || undefined} onChange={(e) => set({ from: e.target.value })} />
          </label>
          <label className="w-[calc(50%-6px)] sm:w-40">
            <span className="field-label">to</span>
            <input type="date" className="input" value={filters.to} min={filters.from || undefined} onChange={(e) => set({ to: e.target.value })} />
          </label>
          {active && (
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
          <EmptyState icon={CalendarX2} title={active ? "No enquiries match these filters" : "No appointment enquiries yet"}>
            {active ? "Try a different search or clear the filters." : "Requests made on the website's Book an Appointment page will appear here."}
          </EmptyState>
        ) : (
          <>
            {/* Desktop / tablet: table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="table">
                <thead>
                  <tr><th>Client</th><th>Contact</th><th>Service</th><th>Preferred date</th><th>Submitted</th><th>Status</th><th><span className="sr-only">Open</span></th></tr>
                </thead>
                <tbody>
                  {data.items.map((a) => (
                    <tr key={a.id} tabIndex={0} className="cursor-pointer" onClick={() => setOpenId(a.id)} onKeyDown={(e) => e.key === "Enter" && setOpenId(a.id)}>
                      <td><span className="font-semibold text-ink">{a.name}</span>{a.hasMessage && <MessageSquareText className="ml-1.5 inline size-3.5 text-muted" aria-label="Has a message" />}</td>
                      <td className="text-[13px]"><span className="block">{a.email}</span><span className="block text-muted">{a.phone || "—"}</span></td>
                      <td>{a.service || <span className="text-muted">—</span>}</td>
                      <td className="whitespace-nowrap">{prettyDate(a.preferredDate)}</td>
                      <td className="whitespace-nowrap" title={fmtDateTime(a.submittedAt)}>{relative(a.submittedAt)}</td>
                      <td><StatusBadge status={a.status} /></td>
                      <td className="text-right"><ChevronRight className="inline size-4 text-line-strong" aria-hidden="true" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Mobile: cards */}
            <ul className="divide-y divide-line md:hidden">
              {data.items.map((a) => (
                <li key={a.id}>
                  <button type="button" onClick={() => setOpenId(a.id)} className="flex w-full items-start justify-between gap-3 px-4 py-4 text-left transition-colors hover:bg-[#f5f7ff]">
                    <span className="min-w-0">
                      <span className="block font-semibold text-ink">{a.name}</span>
                      <span className="mt-0.5 block text-[13px] text-muted">{a.service || "No service chosen"} · {prettyDate(a.preferredDate)}</span>
                      <span className="mt-0.5 block text-[12.5px] text-muted">{relative(a.submittedAt)}</span>
                    </span>
                    <StatusBadge status={a.status} />
                  </button>
                </li>
              ))}
            </ul>
            <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} label="enquiries" />
          </>
        )}
      </section>

      {openId && <Detail id={openId} onClose={() => setOpenId(null)} onChanged={reload} />}
    </>
  );
}
