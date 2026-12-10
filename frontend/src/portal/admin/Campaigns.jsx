import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Archive,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Eye,
  Mail,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCcw,
  Repeat,
  Send,
  ShieldCheck,
} from "lucide-react";
import { api, qs } from "../lib/api";
import { fmtDateTime, fmtNum, fmtPct, relative } from "../lib/format";
import { audienceIncomplete } from "../lib/audience";
import { useAuth } from "./AuthContext";
import { PageHeader } from "./AdminLayout";
import {
  Badge,
  Button,
  ConfirmModal,
  EmptyState,
  ErrorState,
  Field,
  LoadingBlock,
  Modal,
  Notice,
  Pagination,
  Panel,
  SurveyBadge,
  Toggle,
  useAsync,
  useToast,
} from "../components/ui";

export function CampaignStatus({ c }) {
  if (c.status === "archived") return <Badge>Archived</Badge>;
  if (c.status === "paused") return <Badge tone="warn" dot>Paused</Badge>;
  if (c.status === "draft") return <Badge tone="neutral" dot>{c.recurring ? "Schedule not started" : "Draft"}</Badge>;
  // A one-off campaign is "active" once its round has been started — not proof of delivery.
  if (!c.recurring) return <Badge tone="brand" dot>{c.lastRunAt ? "One-off · round started" : "One-off"}</Badge>;
  return <Badge tone="success" dot>Active · every {c.intervalDays} days</Badge>;
}

const RUN_STATUS = {
  preparing: ["Preparing", "neutral"],
  sending: ["Sending", "brand"],
  completed: ["Completed", "success"],
  completed_with_errors: ["Completed with errors", "danger"],
  no_recipients: ["No recipients", "warn"],
};

function audienceText(c) {
  if (c.audience.mode === "tags") return `Groups: ${c.audience.tags.join(", ")}`;
  if (c.audience.mode === "selected") return `${c.audience.recipientIds.length} selected people`;
  return `All active ${c.surveyType === "employee" ? "employees" : "clients"}`;
}

// ---------------------------------------------------------------- editor

function RecipientPicker({ audience, selected, onChange }) {
  const [q, setQ] = useState("");
  const { data, loading } = useAsync(() => api.get(`/admin/recipients${qs({ audience, q, status: "active", limit: 200 })}`), [audience, q]);
  const set = new Set(selected);
  return (
    <div className="rounded-md border border-line">
      <input className="input rounded-b-none border-0 border-b border-line" placeholder="Search active recipients" aria-label="Search recipients" value={q} onChange={(e) => setQ(e.target.value)} />
      <ul className="max-h-56 overflow-auto">
        {loading && !data && <li className="px-3 py-3 text-[13px] text-muted">Loading…</li>}
        {data?.items.map((r) => (
          <li key={r.id}>
            <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-[13.5px] hover:bg-paper">
              <input type="checkbox" className="accent-[#0b4077]" checked={set.has(r.id)}
                onChange={() => { set.has(r.id) ? set.delete(r.id) : set.add(r.id); onChange([...set]); }} />
              <span className="font-medium text-ink">{r.name}</span>
              <span className="text-muted">{r.email}</span>
            </label>
          </li>
        ))}
        {data && !data.items.length && <li className="px-3 py-3 text-[13px] text-muted">No active recipients found.</li>}
      </ul>
      <p className="border-t border-line bg-[#fbfaf7] px-3 py-2 text-[12.5px] text-muted">{selected.length} selected</p>
    </div>
  );
}

function EmailPreview({ surveyType, subject, message, onClose }) {
  const { data, loading, error } = useAsync(() => api.post("/admin/campaigns/preview-email", { surveyType, subject, message }), []);
  return (
    <Modal open onClose={onClose} size="lg" title="Email preview" description={data ? `Subject: ${data.subject}` : undefined}>
      {loading && <LoadingBlock />}
      {error && <ErrorState error={error} />}
      {data && <iframe title="Invitation email preview" sandbox="" srcDoc={data.html} className="h-[560px] w-full rounded-md border border-line bg-paper" />}
    </Modal>
  );
}

function CampaignEditor({ campaign, onClose, onSaved }) {
  const toast = useToast();
  const editing = !!campaign;
  const [form, setForm] = useState(
    campaign
      ? { ...campaign, audience: { ...campaign.audience } }
      : { name: "", surveyType: "employee", audience: { mode: "all", tags: [], recipientIds: [] }, subject: "", message: "", recurring: true, intervalDays: 15 }
  );
  const [count, setCount] = useState(null);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(false);
  const tagsData = useAsync(() => api.get(`/admin/recipients${qs({ audience: form.surveyType, limit: 5 })}`), [form.surveyType]);

  const incomplete = audienceIncomplete(form.audience);
  useEffect(() => {
    // Nothing chosen yet: don't send an audience the API would reject (400).
    if (audienceIncomplete(form.audience)) {
      setCount(null);
      return undefined;
    }
    const t = setTimeout(() => {
      api.post("/admin/campaigns/preview-audience", { surveyType: form.surveyType, audience: form.audience })
        .then((d) => setCount(d.count))
        .catch(() => setCount(null));
    }, 250);
    return () => clearTimeout(t);
  }, [form.surveyType, form.audience]);

  const setAudience = (patch) => setForm((f) => ({ ...f, audience: { ...f.audience, ...patch } }));

  async function save() {
    setSaving(true);
    setError(null);
    setErrors({});
    const body = {
      name: form.name,
      surveyType: form.surveyType,
      audience: form.audience,
      subject: form.subject,
      message: form.message,
      recurring: form.recurring,
      intervalDays: Number(form.intervalDays),
    };
    try {
      const res = editing ? await api.put(`/admin/campaigns/${campaign.id}`, body) : await api.post("/admin/campaigns", body);
      toast(editing ? "Campaign saved." : "Campaign created. Nothing has been sent yet.");
      onSaved(res.campaign);
    } catch (err) {
      setErrors(err.errors || {});
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  const tags = tagsData.data?.tags || [];

  return (
    <Modal open onClose={onClose} size="lg" title={editing ? "Edit campaign" : "New campaign"}
      description={editing ? undefined : "Creating a campaign doesn't send anything. You'll send or start the schedule next."}
      footer={<>
        <Button variant="ghost" onClick={() => setPreview(true)} className="mr-auto"><Eye className="size-4" /> Preview email</Button>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button onClick={save} loading={saving}>{editing ? "Save" : "Create campaign"}</Button>
      </>}
    >
      <div className="space-y-5">
        <Field label="Campaign name" required error={errors.name} hint="Internal name, e.g. “Employee pulse — all staff”.">
          {(p) => <input {...p} className="input" maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />}
        </Field>

        <fieldset>
          <legend className="field-label">Survey</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {["employee", "client"].map((t) => (
              <label key={t} className={`flex items-center gap-3 rounded-md border px-4 py-3 text-[14px] ${editing ? "cursor-not-allowed opacity-60" : "cursor-pointer"} ${form.surveyType === t ? "border-brand bg-mist" : "border-line-strong"}`}>
                <input type="radio" name="surveyType" disabled={editing} className="accent-[#0b4077]" checked={form.surveyType === t}
                  onChange={() => setForm({ ...form, surveyType: t, audience: { mode: "all", tags: [], recipientIds: [] } })} />
                <span className="font-semibold text-ink">{t === "employee" ? "Employee survey" : "Client survey"}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="field-label">Recipients</legend>
          <div className="mb-3 flex flex-wrap gap-2">
            {[["all", "Everyone active"], ["tags", "Groups"], ["selected", "Selected people"]].map(([m, l]) => (
              <button key={m} type="button" onClick={() => setAudience({ mode: m })} aria-pressed={form.audience.mode === m}
                className={`rounded-full border px-3.5 py-1.5 text-[13px] font-medium ${form.audience.mode === m ? "border-brand bg-brand text-white" : "border-line-strong text-ink-2 hover:border-brand"}`}>
                {l}
              </button>
            ))}
          </div>
          {form.audience.mode === "tags" && (
            tags.length ? (
              <div className="flex flex-wrap gap-2">
                {tags.map((t) => {
                  const on = form.audience.tags.includes(t);
                  return (
                    <label key={t} className={`inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-[13.5px] ${on ? "border-brand bg-mist text-ink" : "border-line-strong"}`}>
                      <input type="checkbox" className="accent-[#0b4077]" checked={on}
                        onChange={() => setAudience({ tags: on ? form.audience.tags.filter((x) => x !== t) : [...form.audience.tags, t] })} />
                      {t}
                    </label>
                  );
                })}
              </div>
            ) : <p className="text-[13.5px] text-muted">No groups on this list yet. Add groups to recipients first.</p>
          )}
          {form.audience.mode === "selected" && (
            <RecipientPicker audience={form.surveyType} selected={form.audience.recipientIds} onChange={(ids) => setAudience({ recipientIds: ids })} />
          )}
          {(errors["audience.tags"] || errors["audience.recipientIds"]) && <p className="field-error">{errors["audience.tags"] || errors["audience.recipientIds"]}</p>}
          {incomplete ? (
            <p className="mt-2.5 text-[13.5px] text-muted">{incomplete}</p>
          ) : (
            <p className="mt-2.5 text-[13.5px] text-ink-2">
              <strong className="text-ink">{count === null ? "…" : fmtNum(count)}</strong> active {form.surveyType === "employee" ? "employees" : "clients"} match. Inactive and unsubscribed recipients are never emailed.
            </p>
          )}
        </fieldset>

        <div className="rounded-md border border-line p-4">
          <Toggle checked={form.recurring} onChange={(v) => setForm({ ...form, recurring: v })} label="Recurring invitations"
            description="Send a new round automatically on a fixed cycle. Each person gets at most one invitation per cycle." />
          {form.recurring && (
            <div className="mt-4 flex flex-wrap items-center gap-3 text-[14px]">
              <label htmlFor="interval" className="font-semibold text-ink">Send every</label>
              <input id="interval" type="number" min={1} max={365} className="input w-24" value={form.intervalDays} onChange={(e) => setForm({ ...form, intervalDays: e.target.value })} />
              <span>days</span>
              {Number(form.intervalDays) !== 15 && <button type="button" className="text-[13px] font-semibold text-brand" onClick={() => setForm({ ...form, intervalDays: 15 })}>Use the standard 15 days</button>}
            </div>
          )}
          {errors.intervalDays && <p className="field-error">{errors.intervalDays}</p>}
        </div>

        <Field label="Email subject" hint="Leave blank to use the standard subject." error={errors.subject}>
          {(p) => <input {...p} className="input" maxLength={160} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />}
        </Field>
        <Field label="Message" hint="Optional. Replaces the standard introduction in the email." error={errors.message}>
          {(p) => <textarea {...p} rows={3} className="input" maxLength={1500} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />}
        </Field>
        {error && !Object.keys(errors).length && <ErrorState error={error} compact />}
      </div>
      {preview && <EmailPreview surveyType={form.surveyType} subject={form.subject} message={form.message} onClose={() => setPreview(false)} />}
    </Modal>
  );
}

// ---------------------------------------------------------------- list

export default function Campaigns() {
  const { can } = useAuth();
  const navigate = useNavigate();
  const [archived, setArchived] = useState(false);
  const [creating, setCreating] = useState(false);
  const { data, loading, error, reload } = useAsync(() => api.get(`/admin/campaigns${archived ? "?status=archived" : ""}`), [archived]);

  return (
    <>
      <PageHeader
        eyebrow="Invitations"
        title="Email campaigns"
        description="Send survey invitations now or every 15 days. Each invitation link is personal, so completion is tracked per person."
        actions={can("campaigns:manage") && <Button size="sm" onClick={() => setCreating(true)}><Plus className="size-4" /> New campaign</Button>}
      />
      <div className="mb-4 flex justify-end">
        <label className="inline-flex items-center gap-2 text-[13.5px] text-ink-2">
          <input type="checkbox" className="accent-[#0b4077]" checked={archived} onChange={(e) => setArchived(e.target.checked)} /> Show archived
        </label>
      </div>

      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading && !data ? (
        <Panel><LoadingBlock rows={6} /></Panel>
      ) : !data.items.length ? (
        <Panel>
          <EmptyState icon={Mail} title={archived ? "No archived campaigns" : "No campaigns yet"}
            action={!archived && can("campaigns:manage") && <Button onClick={() => setCreating(true)}><Plus className="size-4" /> Create a campaign</Button>}>
            Create a campaign for employees or clients, choose who receives it, then send it now or start the 15-day schedule.
          </EmptyState>
        </Panel>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {data.items.map((c) => {
            const s = c.lastRun?.stats;
            return (
              <Link key={c.id} to={`/admin/campaigns/${c.id}`} className="panel block p-5 transition-colors hover:border-brand">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[16px] font-semibold text-ink">{c.name}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-3 text-[13px] text-muted"><SurveyBadge type={c.surveyType} /> {audienceText(c)} · {fmtNum(c.audienceSize)} people</p>
                  </div>
                  <CampaignStatus c={c} />
                </div>
                <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4 text-[13px] sm:grid-cols-4">
                  <div><dt className="text-muted">Next send</dt><dd className="m-0 font-semibold text-ink">{c.status === "active" && c.recurring && c.nextRunAt ? relative(c.nextRunAt) : "—"}</dd></div>
                  <div><dt className="text-muted">Last round started</dt><dd className="m-0 font-semibold text-ink">{c.lastRunAt ? relative(c.lastRunAt) : "Never"}</dd></div>
                  <div><dt className="text-muted">Last round</dt><dd className="m-0 font-semibold tabular-nums text-ink">{s ? `${s.sent} sent${s.notSent ? ` · ${s.notSent} not sent (email off)` : ""}${s.failed ? ` · ${s.failed} failed` : ""}` : "—"}</dd></div>
                  <div><dt className="text-muted">Completed</dt><dd className="m-0 font-semibold tabular-nums text-ink">{s && s.sent ? `${s.completed} (${fmtPct(s.completed / s.sent)})` : "—"}</dd></div>
                </dl>
              </Link>
            );
          })}
        </div>
      )}
      {creating && <CampaignEditor onClose={() => setCreating(false)} onSaved={(c) => { setCreating(false); navigate(`/admin/campaigns/${c.id}`); }} />}
    </>
  );
}

// ---------------------------------------------------------------- detail

const INV_STATUS = {
  queued: ["Queued", "neutral"],
  held: ["Held (paused)", "warn"],
  sending: ["Sending", "brand"],
  sent: ["Sent", "success"],
  failed: ["Failed", "danger"],
  cancelled: ["Cancelled", "neutral"],
};
const DELIVERY = { delivered: "Delivered", bounced: "Bounced", complained: "Marked as spam", delayed: "Delayed", unknown: "", not_sent: "" };
// Log mode: processed, but nothing left the server.
const invStatus = (i) => (i.status === "sent" && i.deliveryStatus === "not_sent" ? ["Not sent (email off)", "warn"] : INV_STATUS[i.status]);

function RunInvitations({ campaignId, run, onClose, canManage, onRetried }) {
  const toast = useToast();
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [retrying, setRetrying] = useState(false);
  const { data, loading, error, reload } = useAsync(() => api.get(`/admin/campaigns/${campaignId}/runs/${run.id}/invitations${qs({ status, page })}`), [status, page]);

  async function retry() {
    setRetrying(true);
    try {
      const res = await api.post(`/admin/campaigns/${campaignId}/runs/${run.id}/retry`);
      toast(`${res.requeued} failed invitation${res.requeued === 1 ? "" : "s"} queued again.`);
      reload();
      onRetried();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setRetrying(false);
    }
  }

  return (
    <Modal open onClose={onClose} size="xl" title={`Round ${run.cycle} · ${run.trigger === "schedule" ? "scheduled" : "manual"} send`} description={fmtDateTime(run.startedAt)}
      footer={canManage && run.stats.failed > 0 ? <Button onClick={retry} loading={retrying}><RefreshCcw className="size-4" /> Retry {run.stats.failed} failed</Button> : null}
    >
      <div className="mb-3 flex justify-end">
        <select className="input w-auto" aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {Object.entries(INV_STATUS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </div>
      {error && <ErrorState error={error} onRetry={reload} />}
      {loading && !data && <LoadingBlock />}
      {data && (
        <div className="overflow-hidden rounded-md border border-line">
          <div className="overflow-x-auto">
            <table className="table text-[13.5px]">
              <thead><tr><th>Recipient</th><th>Status</th><th>Delivery</th><th>Opened link</th><th>Completed</th><th>Notes</th></tr></thead>
              <tbody>
                {data.items.map((i) => (
                  <tr key={i.id}>
                    <td><span className="font-semibold text-ink">{i.recipient.name}</span><span className="block text-[12.5px] text-muted">{i.recipient.email}</span></td>
                    <td><Badge tone={invStatus(i)[1]}>{invStatus(i)[0]}</Badge>{i.attempts > 1 && <span className="ml-1.5 text-[12px] text-muted">{i.attempts} tries</span>}</td>
                    <td>{DELIVERY[i.deliveryStatus] || <span className="text-muted">—</span>}</td>
                    <td className="whitespace-nowrap">{i.openedAt ? fmtDateTime(i.openedAt) : <span className="text-muted">—</span>}</td>
                    <td className="whitespace-nowrap">{i.completedAt ? <span className="inline-flex items-center gap-1 text-success"><CheckCircle2 className="size-4" />{fmtDateTime(i.completedAt)}</span> : <span className="text-muted">—</span>}</td>
                    <td className="max-w-[240px] text-[12.5px] text-muted">{i.lastError}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!data.items.length && <EmptyState title="No invitations with this status" />}
          <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} label="invitations" />
        </div>
      )}
    </Modal>
  );
}

export function CampaignDetail() {
  const { id } = useParams();
  const { can } = useAuth();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(null); // 'send' | 'activate' | 'pause' | 'resume' | 'archive'
  const [newCycle, setNewCycle] = useState(false);
  const [startAt, setStartAt] = useState("");
  const [busy, setBusy] = useState(false);
  const [openRun, setOpenRun] = useState(null);
  const { data, loading, error, reload } = useAsync(() => api.get(`/admin/campaigns/${id}`), [id]);
  const manage = can("campaigns:manage");

  // Refresh while a round is still sending.
  useEffect(() => {
    if (!data?.runs?.some((r) => r.status === "sending" || r.status === "preparing")) return undefined;
    const t = setTimeout(reload, 5000);
    return () => clearTimeout(t);
  }, [data, reload]);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading && !data) return <Panel><LoadingBlock rows={8} /></Panel>;
  const c = data.campaign;

  async function act(kind) {
    setBusy(true);
    try {
      if (kind === "send") {
        const res = await api.post(`/admin/campaigns/${id}/send`, { newCycle });
        const off = data.emailTransport !== "resend" ? " Email delivery is off, so nothing will be delivered." : "";
        toast(res.run.queued ? `${res.run.queued} invitations queued for round ${res.run.cycle}.${off}` : `No new invitations — everyone in round ${res.run.cycle} was already invited.`);
      } else if (kind === "activate") {
        await api.post(`/admin/campaigns/${id}/activate`, startAt ? { startAt: new Date(startAt).toISOString() } : {});
        toast(data.emailTransport !== "resend" ? "Schedule started. Email delivery is off, so nothing will be delivered." : "Schedule started.");
      } else {
        await api.post(`/admin/campaigns/${id}/${kind}`);
        toast({ pause: "Campaign paused. Queued emails are on hold.", resume: "Campaign resumed.", archive: "Campaign archived." }[kind]);
      }
      setConfirm(null);
      setNewCycle(false);
      reload();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  const transportNote = data.emailTransport !== "resend";

  return (
    <>
      <Link to="/admin/campaigns" className="mb-4 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-brand"><ArrowLeft className="size-4" /> All campaigns</Link>
      <PageHeader
        title={c.name}
        description={<span className="flex flex-wrap items-center gap-3"><SurveyBadge type={c.surveyType} /> <CampaignStatus c={c} /></span>}
        actions={manage && c.status !== "archived" && (
          <>
            <Button variant="ghost" size="sm" onClick={() => setEditing(true)}><Pencil className="size-4" /> Edit</Button>
            {c.status === "active" && c.recurring && <Button variant="secondary" size="sm" onClick={() => setConfirm("pause")}><Pause className="size-4" /> Pause</Button>}
            {c.status === "paused" && <Button variant="secondary" size="sm" onClick={() => setConfirm("resume")}><Play className="size-4" /> Resume</Button>}
            {c.status === "draft" && c.recurring && <Button variant="secondary" size="sm" onClick={() => setConfirm("activate")}><Repeat className="size-4" /> Start schedule</Button>}
            {c.status !== "paused" && <Button size="sm" onClick={() => setConfirm("send")}><Send className="size-4" /> Send now</Button>}
          </>
        )}
      />

      {transportNote && (
        <Notice tone="warn" className="mb-5">
          Email is in <strong>{data.emailTransport}</strong> mode: rounds, invitations and links are created and tracked, but nothing is delivered to inboxes.
        </Notice>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Audience", `${fmtNum(c.audienceSize)} active`, audienceText(c)],
          ["Current round", c.currentCycle ? `Round ${c.currentCycle}` : "Not started", c.cycleStartedAt ? `Started ${fmtDateTime(c.cycleStartedAt)}` : "No invitations sent yet"],
          ["Next automatic send", c.recurring ? (c.status === "active" && c.nextRunAt ? fmtDateTime(c.nextRunAt) : c.status === "paused" ? "Paused" : "Schedule not started") : "One-off", c.recurring ? `Every ${c.intervalDays} days` : "No schedule"],
          ["Last round started", c.lastRunAt ? fmtDateTime(c.lastRunAt) : "Never", c.lastRunAt ? relative(c.lastRunAt) : ""],
        ].map(([label, value, sub]) => (
          <div key={label} className="panel p-5">
            <p className="text-[13px] font-medium text-muted">{label}</p>
            <p className="mt-1.5 text-[17px] font-semibold text-ink">{value}</p>
            <p className="mt-1 text-[12.5px] text-muted">{sub}</p>
          </div>
        ))}
      </div>

      <Panel className="mt-6" title="Campaign history" subtitle="Every scheduled and manual send" bodyClassName="">
        {!data.runs.length ? (
          <EmptyState icon={CalendarClock} title="Nothing sent yet">
            {c.recurring ? "Start the schedule to send the first round now and then every " + c.intervalDays + " days, or send a one-off round." : "Use “Send now” to invite this audience."}
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Started</th><th>Round</th><th>Type</th><th>Status</th><th className="text-right">Sent</th><th className="text-right">Failed</th><th className="text-right">Delivered</th><th className="text-right">Opened</th><th className="text-right">Completed</th><th className="text-right">Skipped</th></tr></thead>
              <tbody>
                {data.runs.map((r) => (
                  <tr key={r.id} tabIndex={0} className="cursor-pointer hover:bg-[#fbfaf7]" onClick={() => setOpenRun(r)} onKeyDown={(e) => e.key === "Enter" && setOpenRun(r)}>
                    <td className="whitespace-nowrap text-ink">{fmtDateTime(r.startedAt)}</td>
                    <td className="tabular-nums">{r.cycle}</td>
                    <td>{r.trigger === "schedule" ? "Scheduled" : r.trigger === "manual" ? "Manual" : "Retry"}</td>
                    <td><Badge tone={RUN_STATUS[r.status][1]}>{RUN_STATUS[r.status][0]}</Badge>{r.stats.held > 0 && <span className="ml-1.5 text-[12px] text-warn">{r.stats.held} held</span>}</td>
                    <td className="text-right tabular-nums">{r.stats.sent}{r.stats.notSent ? <span className="block text-[12px] text-warn">{r.stats.notSent} not sent (email off)</span> : null}</td>
                    <td className={`text-right tabular-nums ${r.stats.failed ? "font-semibold text-crisis" : ""}`}>{r.stats.failed}</td>
                    <td className="text-right tabular-nums">{r.stats.delivered || <span className="text-muted">—</span>}</td>
                    <td className="text-right tabular-nums">{r.stats.opened}</td>
                    <td className="text-right tabular-nums">{r.stats.completed}{r.stats.sent ? <span className="text-muted"> ({fmtPct(r.stats.completed / r.stats.sent)})</span> : null}</td>
                    <td className="text-right tabular-nums text-muted" title="Already invited in this round">{r.skippedDuplicates}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <p className="mt-3 flex items-start gap-2 text-[13px] text-muted">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        Each person receives at most one invitation per round, even if a round is sent manually more than once. “Delivered” needs Resend delivery webhooks to be configured.
      </p>

      {manage && c.status !== "archived" && (
        <div className="mt-8 border-t border-line pt-6">
          <Button variant="danger" size="sm" onClick={() => setConfirm("archive")}><Archive className="size-4" /> Archive campaign</Button>
        </div>
      )}

      {editing && <CampaignEditor campaign={c} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); reload(); }} />}
      {openRun && <RunInvitations campaignId={id} run={openRun} canManage={manage} onClose={() => setOpenRun(null)} onRetried={reload} />}

      <ConfirmModal open={confirm === "send"} onClose={() => setConfirm(null)} onConfirm={() => act("send")} loading={busy} title="Send invitations now?" confirmLabel="Send now">
        {c.currentCycle ? (
          <>
            <p>This sends round {c.currentCycle} invitations to anyone in the audience who hasn't been invited in this round yet (for example, people added since it started).</p>
            <label className="mt-4 flex items-start gap-3 rounded-md border border-line p-3">
              <input type="checkbox" className="mt-0.5 accent-[#0b4077]" checked={newCycle} onChange={(e) => setNewCycle(e.target.checked)} />
              <span><strong className="text-ink">Start a new round instead</strong><span className="block text-[13px] text-muted">Invites everyone again.{c.recurring && c.status === "active" ? ` The next automatic send moves to ${c.intervalDays} days from now.` : ""}</span></span>
            </label>
          </>
        ) : (
          <p>This starts round 1 and invites {fmtNum(c.audienceSize)} {c.surveyType === "employee" ? "employees" : "clients"}.{c.recurring && c.status === "draft" ? " The automatic schedule stays off until you start it." : ""}</p>
        )}
      </ConfirmModal>
      <ConfirmModal open={confirm === "activate"} onClose={() => setConfirm(null)} onConfirm={() => act("activate")} loading={busy} title="Start the recurring schedule?" confirmLabel="Start schedule">
        <p>Invitations go to {fmtNum(c.audienceSize)} people, then automatically every {c.intervalDays} days. You can pause at any time.</p>
        <label htmlFor="startAt" className="field-label mt-4">First send (optional)</label>
        <input id="startAt" type="datetime-local" className="input" value={startAt} onChange={(e) => setStartAt(e.target.value)} />
        <p className="field-hint">Leave blank to send the first round within a minute.</p>
      </ConfirmModal>
      <ConfirmModal open={confirm === "pause"} onClose={() => setConfirm(null)} onConfirm={() => act("pause")} loading={busy} title="Pause this campaign?" confirmLabel="Pause">
        No new rounds will start and any emails still queued are held until you resume.
      </ConfirmModal>
      <ConfirmModal open={confirm === "resume"} onClose={() => setConfirm(null)} onConfirm={() => act("resume")} loading={busy} title="Resume this campaign?" confirmLabel="Resume">
        Held emails will be sent. If a round came due while paused, it starts within a minute; otherwise the schedule continues as planned.
      </ConfirmModal>
      <ConfirmModal open={confirm === "archive"} onClose={() => setConfirm(null)} onConfirm={() => act("archive")} loading={busy} danger title="Archive this campaign?" confirmLabel="Archive">
        The schedule stops and anything still queued is cancelled. History and completion data are kept. Existing invitation links keep working until they expire.
      </ConfirmModal>
    </>
  );
}
