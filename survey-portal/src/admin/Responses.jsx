import { useEffect, useState } from "react";
import { Navigate, useParams, useSearchParams } from "react-router-dom";
import { Download, Eye, FileSpreadsheet, MessageSquareText, Search, ShieldCheck, Trash2 } from "lucide-react";
import { api, download, qs } from "../lib/api";
import { fmtDateTime, fmtRating } from "../lib/format";
import { useAuth } from "./AuthContext";
import { PageHeader } from "./AdminLayout";
import { RatingPill } from "./Overview";
import {
  Badge,
  Button,
  ConfirmModal,
  EmptyState,
  ErrorState,
  LoadingBlock,
  Modal,
  Pagination,
  Panel,
  useAsync,
  useToast,
} from "../components/ui";

const EMPTY_FILTERS = { q: "", from: "", to: "", rating: "", hasComment: "", source: "", sort: "newest" };
const RATING_RANGES = { low: { maxRating: 2.49 }, mid: { minRating: 2.5, maxRating: 3.99 }, high: { minRating: 4 } };

function AnswerValue({ answer }) {
  if (answer.type === "rating") {
    return (
      <span className="inline-flex items-center gap-2">
        <span className="flex gap-[2px]" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((n) => (
            <span key={n} className={`h-2.5 w-5 rounded-[2px] ${n <= answer.value ? "bg-brand" : "bg-paper-2"}`} />
          ))}
        </span>
        <span className="font-semibold text-ink">{answer.value} / 5</span>
      </span>
    );
  }
  if (answer.type === "multi_choice" || answer.type === "single_choice") {
    const labels = answer.labels?.length ? answer.labels : [].concat(answer.value);
    return (
      <span className="flex flex-wrap gap-1.5">
        {labels.map((l) => (
          <Badge key={l} tone="brand">
            {l}
          </Badge>
        ))}
      </span>
    );
  }
  return <p className="whitespace-pre-line rounded-md bg-paper px-3.5 py-2.5 text-[14px] leading-relaxed text-ink">{answer.value}</p>;
}

function ResponseDetail({ id, onClose, onDeleted }) {
  const { can } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => api.get(`/admin/responses/${id}`), [id]);
  const [reveal, setReveal] = useState({ open: false, reason: "", email: null, loading: false, error: null });
  const [confirm, setConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const r = data?.response;

  async function doReveal() {
    setReveal((s) => ({ ...s, loading: true, error: null }));
    try {
      const res = await api.post(`/admin/responses/${id}/reveal-contact`, { reason: reveal.reason });
      setReveal({ open: false, reason: "", email: res.email, loading: false, error: null });
    } catch (err) {
      setReveal((s) => ({ ...s, loading: false, error: err }));
    }
  }

  async function doDelete() {
    setDeleting(true);
    try {
      await api.del(`/admin/responses/${id}`);
      toast("Response deleted.");
      onDeleted();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setDeleting(false);
      setConfirm(false);
    }
  }

  return (
    <Modal open onClose={onClose} size="lg" title={r ? r.name : "Response"} description={r ? `Submitted ${fmtDateTime(r.submittedAt)}` : undefined}
      footer={r && can("responses:delete") ? (
        <Button variant="danger" size="sm" onClick={() => setConfirm(true)}><Trash2 className="size-4" /> Delete response</Button>
      ) : null}
    >
      {loading && <LoadingBlock rows={6} />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {r && (
        <div className="space-y-6">
          <div className="grid gap-4 rounded-md border border-line p-4 sm:grid-cols-3">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">Email</p>
              <p className="mt-1 break-all text-[14px] font-medium text-ink">{reveal.email || r.email}</p>
              {!reveal.email && can("contacts:reveal") && (
                <button type="button" onClick={() => setReveal((s) => ({ ...s, open: true }))} className="mt-1 inline-flex items-center gap-1 text-[12.5px] font-semibold text-brand">
                  <Eye className="size-3.5" /> Show full email
                </button>
              )}
              {reveal.email && <p className="mt-1 inline-flex items-center gap-1 text-[12px] text-success"><ShieldCheck className="size-3.5" /> Access recorded in audit log</p>}
            </div>
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">Average rating</p>
              <p className="mt-1"><RatingPill value={r.ratingAverage} /></p>
            </div>
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">Source</p>
              <p className="mt-1 text-[14px] text-ink">{r.source === "invitation" ? "Email invitation" : "Survey link"}</p>
            </div>
          </div>

          <ol className="space-y-5">
            {r.answers.map((a) => (
              <li key={a.questionId} className="border-b border-line pb-5 last:border-0">
                <p className="eyebrow mb-1 text-[11.5px]">{a.category}</p>
                <p className="mb-2.5 text-[14.5px] font-semibold text-ink">
                  {a.prompt}
                  {a.questionVersion > 1 && <span className="ml-2 text-[12px] font-normal text-muted">(question v{a.questionVersion})</span>}
                </p>
                <AnswerValue answer={a} />
              </li>
            ))}
          </ol>

          <div>
            <p className="mb-2 text-[14.5px] font-semibold text-ink">Additional comments</p>
            {r.comment ? <p className="whitespace-pre-line rounded-md bg-paper px-3.5 py-2.5 text-[14px] leading-relaxed text-ink">{r.comment}</p> : <p className="text-[14px] text-muted">No comment.</p>}
          </div>
        </div>
      )}

      <Modal open={reveal.open} onClose={() => setReveal((s) => ({ ...s, open: false }))} size="sm" title="Show full contact details"
        footer={<>
          <Button variant="secondary" onClick={() => setReveal((s) => ({ ...s, open: false }))}>Cancel</Button>
          <Button onClick={doReveal} loading={reveal.loading} disabled={reveal.reason.trim().length < 3}>Show email</Button>
        </>}
      >
        <p className="mb-4 text-[14px]">Full contact details are only for a legitimate operational need. Your name, the reason and the time are recorded in the audit log.</p>
        <label htmlFor="reveal-reason" className="field-label">Reason</label>
        <input id="reveal-reason" className="input" maxLength={200} placeholder="e.g. Follow up on workplace concern" value={reveal.reason} onChange={(e) => setReveal((s) => ({ ...s, reason: e.target.value }))} />
        {reveal.error && <div className="mt-3"><ErrorState error={reveal.error} compact /></div>}
      </Modal>

      <ConfirmModal open={confirm} onClose={() => setConfirm(false)} onConfirm={doDelete} loading={deleting} danger title="Delete this response?" confirmLabel="Delete permanently">
        This permanently removes the response from all reports. Use this only for data-deletion requests or test data. The deletion is recorded in the audit log.
      </ConfirmModal>
    </Modal>
  );
}

function ExportMenu({ type, filters }) {
  const { can } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(null);
  const [contacts, setContacts] = useState(false);

  async function run(format) {
    setBusy(format);
    try {
      await download(`/admin/exports/responses.${format}${qs({ type, ...filters, includeContacts: contacts ? "true" : undefined })}`);
      toast(contacts ? "Export with full contact details downloaded (logged)." : "Export downloaded.");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {can("contacts:reveal") && (
        <label className="mr-1 inline-flex items-center gap-2 text-[13px] text-ink-2" title="Include unmasked emails. Logged in the audit log.">
          <input type="checkbox" checked={contacts} onChange={(e) => setContacts(e.target.checked)} className="accent-[#0b4077]" />
          Include full emails
        </label>
      )}
      <Button variant="secondary" size="sm" loading={busy === "csv"} onClick={() => run("csv")}><Download className="size-4" /> CSV</Button>
      <Button variant="secondary" size="sm" loading={busy === "xlsx"} onClick={() => run("xlsx")}><FileSpreadsheet className="size-4" /> Excel</Button>
    </div>
  );
}

export default function Responses() {
  const { type } = useParams();
  const [params, setParams] = useSearchParams();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [draftQ, setDraftQ] = useState("");
  const [page, setPage] = useState(1);
  const openId = params.get("open");

  useEffect(() => {
    setFilters(EMPTY_FILTERS);
    setDraftQ("");
    setPage(1);
  }, [type]);

  useEffect(() => {
    const t = setTimeout(() => {
      setFilters((f) => (f.q === draftQ ? f : { ...f, q: draftQ }));
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [draftQ]);

  const query = {
    type,
    q: filters.q,
    from: filters.from,
    to: filters.to,
    hasComment: filters.hasComment,
    source: filters.source,
    sort: filters.sort,
    ...(RATING_RANGES[filters.rating] || {}),
  };
  const { data, loading, error, reload } = useAsync(() => api.get(`/admin/responses${qs({ ...query, page })}`), [JSON.stringify(query), page]);

  if (type !== "employee" && type !== "client") return <Navigate to="/admin" replace />;

  const set = (k) => (e) => {
    setFilters((f) => ({ ...f, [k]: e.target.value }));
    setPage(1);
  };
  const active = Object.entries(filters).some(([k, v]) => k !== "sort" && v) || draftQ;
  const exportFilters = { ...query };
  delete exportFilters.type;
  delete exportFilters.sort;

  return (
    <>
      <PageHeader
        eyebrow={type === "employee" ? "Employee survey" : "Client survey"}
        title={type === "employee" ? "Employee feedback" : "Client feedback"}
        description={
          type === "employee"
            ? "Workplace feedback from Dove Health staff. Email addresses are masked by default."
            : "Service feedback from clients. Email addresses are masked by default."
        }
        actions={<ExportMenu type={type} filters={exportFilters} />}
      />

      <Panel bodyClassName="">
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-2 lg:grid-cols-[minmax(200px,1.4fr)_repeat(5,minmax(0,1fr))]">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input className="input pl-9" placeholder="Name, comment or exact email" aria-label="Search responses" value={draftQ} onChange={(e) => setDraftQ(e.target.value)} />
          </div>
          <input type="date" className="input" aria-label="From date" value={filters.from} onChange={set("from")} max={filters.to || undefined} />
          <input type="date" className="input" aria-label="To date" value={filters.to} onChange={set("to")} min={filters.from || undefined} />
          <select className="input" aria-label="Average rating" value={filters.rating} onChange={set("rating")}>
            <option value="">Any rating</option>
            <option value="low">Low (below 2.5)</option>
            <option value="mid">Middle (2.5–3.9)</option>
            <option value="high">High (4 and above)</option>
          </select>
          <select className="input" aria-label="Comments" value={filters.hasComment} onChange={set("hasComment")}>
            <option value="">With or without comments</option>
            <option value="true">With written feedback</option>
            <option value="false">Ratings only</option>
          </select>
          <select className="input" aria-label="Sort" value={filters.sort} onChange={set("sort")}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="rating_low">Lowest rating</option>
            <option value="rating_high">Highest rating</option>
          </select>
        </div>
        {active && (
          <div className="flex items-center justify-between border-b border-line bg-[#fbfaf7] px-4 py-2 text-[13px]">
            <span className="text-muted">{data ? `${data.total.toLocaleString()} matching responses` : "Filtering…"}</span>
            <button type="button" className="font-semibold text-brand" onClick={() => { setFilters(EMPTY_FILTERS); setDraftQ(""); setPage(1); }}>Clear filters</button>
          </div>
        )}

        {error ? (
          <div className="p-4"><ErrorState error={error} onRetry={reload} /></div>
        ) : loading && !data ? (
          <LoadingBlock rows={8} />
        ) : !data?.items.length ? (
          <EmptyState title={active ? "No responses match these filters" : "No responses yet"}>
            {active ? "Try widening the date range or clearing filters." : "Responses will appear here when people complete the survey."}
          </EmptyState>
        ) : (
          <div className={`overflow-x-auto ${loading ? "opacity-60" : ""}`}>
            <table className="table">
              <thead>
                <tr>
                  <th>Submitted</th>
                  <th>Respondent</th>
                  <th>Avg. rating</th>
                  <th className="min-w-[280px]">Written feedback</th>
                  <th>Source</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((r) => {
                  const text = [r.comment, ...r.answers.filter((a) => a.type === "text").map((a) => a.value)].filter(Boolean).join(" · ");
                  return (
                    <tr
                      key={r.id}
                      tabIndex={0}
                      onClick={() => setParams({ open: r.id })}
                      onKeyDown={(e) => e.key === "Enter" && setParams({ open: r.id })}
                      className="cursor-pointer hover:bg-[#fbfaf7]"
                    >
                      <td className="whitespace-nowrap text-ink">{fmtDateTime(r.submittedAt)}</td>
                      <td>
                        <span className="font-semibold text-ink">{r.name}</span>
                        <span className="block text-[12.5px] text-muted">{r.email}</span>
                      </td>
                      <td><RatingPill value={r.ratingAverage} /><span className="sr-only">{fmtRating(r.ratingAverage)}</span></td>
                      <td>
                        {text ? (
                          <span className="flex gap-2"><MessageSquareText className="mt-0.5 size-4 shrink-0 text-dove" aria-hidden="true" /><span className="line-clamp-2">{text}</span></span>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td>{r.source === "invitation" ? <Badge tone="brand">Invitation</Badge> : <Badge>Link</Badge>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} label="responses" />}
      </Panel>

      {openId && (
        <ResponseDetail
          id={openId}
          onClose={() => setParams({})}
          onDeleted={() => {
            setParams({});
            reload();
          }}
        />
      )}
    </>
  );
}
