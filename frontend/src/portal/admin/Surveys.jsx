import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, Copy, ExternalLink, Eye, History, Send } from "lucide-react";
import { api } from "../lib/api";
import { fmtDateTime } from "../lib/format";
import { PageHeader } from "./AdminLayout";
import { Badge, Button, ConfirmModal, ErrorState, Field, LoadingBlock, Modal, Panel, Toggle, useAsync, useToast } from "../components/ui";

const LABEL = { employee: "Employee survey", client: "Client feedback" };
const when = (d) => (d ? fmtDateTime(d) : "—");

function DeliveryBadge({ status, deliveryStatus }) {
  if (status === "failed") return <Badge tone="danger">Failed</Badge>;
  if (status === "not_sent" || deliveryStatus === "not_sent") return <Badge tone="warn">Not sent (email off)</Badge>;
  if (deliveryStatus === "bounced" || deliveryStatus === "complained") return <Badge tone="danger">{deliveryStatus === "bounced" ? "Bounced" : "Complaint"}</Badge>;
  if (deliveryStatus === "delivered") return <Badge tone="success">Delivered</Badge>;
  if (status === "sent") return <Badge tone="success">Sent</Badge>;
  return <Badge>{status}</Badge>;
}

// Responses submitted from the address a link was sent to (masked; opening one is audited
// like any response view). Revealing the address needs a reason and the password.
function LinkedResponses({ delivery, type, onClose }) {
  const toast = useToast();
  const { data, loading, error } = useAsync(() => api.get(`/admin/management/deliveries/${delivery.id}/responses`), [delivery.id]);
  const [reason, setReason] = useState("");
  const [email, setEmail] = useState(null);
  const [busy, setBusy] = useState(false);

  async function reveal() {
    setBusy(true);
    try {
      setEmail((await api.post(`/admin/management/deliveries/${delivery.id}/reveal-contact`, { reason })).email);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} size="md" title="Linked responses" description={`Link sent to ${delivery.email} on ${when(delivery.at)}`}>
      <div className="space-y-5 text-[14px]">
        {loading && <LoadingBlock rows={2} />}
        {error && <ErrorState error={error} compact />}
        {data && (data.items.length ? (
          <ul className="divide-y divide-line rounded-md border border-line">
            {data.items.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <span><span className="font-semibold text-ink">{r.name}</span> <span className="text-muted">{r.email} · {when(r.submittedAt)}</span></span>
                <Link className="font-semibold text-brand" to={`/admin/responses/${type}?open=${r.id}`}>Open</Link>
              </li>
            ))}
          </ul>
        ) : <p className="text-muted">No response from this address since the link was sent.</p>)}
        <div className="border-t border-line pt-4">
          {email ? (
            <p>Full email: <span className="font-semibold text-ink">{email}</span> <span className="text-muted">(recorded in the audit log)</span></p>
          ) : (
            <div className="flex flex-wrap items-end gap-2">
              <Field label="Reason for showing the full email" className="min-w-[14rem] flex-1">
                {(p) => <input {...p} className="input" maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Follow up on feedback" />}
              </Field>
              <Button variant="secondary" loading={busy} disabled={reason.trim().length < 3} onClick={reveal}><Eye className="size-4" /> Show email</Button>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

function HistoryModal({ type, onClose }) {
  const { data, loading, error } = useAsync(() => api.get(`/admin/management/${type}/history`), [type]);
  const [linked, setLinked] = useState(null);
  return (
    <Modal open onClose={onClose} size="xl" title={`${LABEL[type]} — delivery history`}>
      {loading && <LoadingBlock rows={5} />}
      {error && <ErrorState error={error} />}
      {data && (
        <div className="space-y-8">
          <section>
            <h3 className="mb-2 text-[15px] font-semibold text-ink">Individual links</h3>
            {data.individual.length ? (
              <div className="overflow-x-auto"><table className="table">
                <thead><tr><th>Sent</th><th>To</th><th>Status</th><th>Responded</th><th><span className="sr-only">Actions</span></th></tr></thead>
                <tbody>
                  {data.individual.map((d) => (
                    <tr key={d.id}>
                      <td className="whitespace-nowrap">{when(d.at)}</td>
                      <td>{d.name && <span className="block font-semibold text-ink">{d.name}</span>}<span className="text-muted">{d.email}</span></td>
                      <td><DeliveryBadge status={d.status} deliveryStatus={d.deliveryStatus} />{d.error && <span className="mt-1 block max-w-[22rem] text-[12px] text-crisis">{d.error}</span>}</td>
                      <td>{d.responded ? <Badge tone="success">Yes</Badge> : <span className="text-muted">Not yet</span>}</td>
                      <td className="text-right"><Button variant="ghost" size="sm" onClick={() => setLinked(d)}>Responses</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            ) : <p className="text-[14px] text-muted">No individual links sent yet.</p>}
          </section>
          <section>
            <h3 className="mb-2 text-[15px] font-semibold text-ink">Automatic emails</h3>
            {data.automatic.length ? (
              <div className="overflow-x-auto"><table className="table">
                <thead><tr><th>Run</th><th>Recipients</th><th>Sent</th><th>Not sent (email off)</th><th>Failed</th><th>Skipped</th><th>Completed survey</th></tr></thead>
                <tbody>
                  {data.automatic.map((r) => (
                    <tr key={r.id}>
                      <td className="whitespace-nowrap">{when(r.at)}</td>
                      <td>{r.recipients}</td>
                      <td>{r.sent - r.notSent}</td>
                      <td>{r.notSent || "—"}</td>
                      <td className={r.failed ? "text-crisis" : ""}>{r.failed}</td>
                      <td>{r.skipped}</td>
                      <td>{r.completed}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            ) : <p className="text-[14px] text-muted">No automatic emails sent yet.</p>}
          </section>
        </div>
      )}
      {linked && <LinkedResponses delivery={linked} type={type} onClose={() => setLinked(null)} />}
    </Modal>
  );
}

function SurveyCard({ s, reload }) {
  const toast = useToast();
  const a = s.automation;
  const [busy, setBusy] = useState(null);
  const [link, setLink] = useState({ email: "", name: "" });
  const [lastSend, setLastSend] = useState(null);
  const [interval, setIntervalDays] = useState(String(a.intervalDays));
  const [confirmOn, setConfirmOn] = useState(false);
  const [history, setHistory] = useState(false);

  const run = async (key, fn) => {
    setBusy(key);
    try {
      await fn();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(null);
    }
  };

  const setActive = (active) => run("active", async () => {
    await api.put(`/admin/management/${s.type}/active`, { active });
    toast(active ? "Survey is open." : "Survey is closed: the link shows that it isn't open.");
    reload();
  });

  const sendLink = (e) => {
    e.preventDefault();
    run("send", async () => {
      const res = await api.post(`/admin/management/${s.type}/send-link`, { email: link.email.trim(), name: link.name.trim() });
      setLastSend(res.delivery);
      setLink({ email: "", name: "" });
      reload();
    });
  };

  const saveAutomation = (enabled) => run("auto", async () => {
    await api.put(`/admin/management/${s.type}/automation`, { enabled, intervalDays: Number(interval) });
    toast(enabled ? "Automatic emails are on." : "Automatic emails are paused.");
    setConfirmOn(false);
    reload();
  });

  const copy = () => navigator.clipboard.writeText(s.publicUrl).then(() => toast("Link copied."));
  const intervalValid = /^\d+$/.test(interval) && Number(interval) >= 1 && Number(interval) <= 365;

  return (
    <Panel
      title={<span className="flex items-center gap-2">{s.title} <Badge>{LABEL[s.type]}</Badge></span>}
      actions={<Button variant="ghost" size="sm" onClick={() => setHistory(true)}><History className="size-4" /> Delivery history</Button>}
    >
      <div className="space-y-6 text-[14px]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <Toggle checked={s.active} disabled={busy === "active"} onChange={setActive} label={s.active ? "Active" : "Inactive"}
            description={s.active ? "Anyone with the link can respond." : "The link shows that the survey isn't open."} />
          <div className="text-right"><div className="text-[1.6rem] font-semibold leading-none text-ink">{s.responses.toLocaleString()}</div>
            <Link to={`/admin/responses/${s.type}`} className="text-[13px] font-semibold text-brand">responses</Link></div>
        </div>

        <div>
          <p className="field-label">Public survey link</p>
          <div className="flex gap-2">
            <input readOnly className="input flex-1 text-[13.5px]" value={s.publicUrl} onFocus={(e) => e.target.select()} aria-label="Public survey link" />
            <Button variant="secondary" onClick={copy}><Copy className="size-4" /> Copy</Button>
            <a className="btn btn-ghost" href={s.publicUrl} target="_blank" rel="noreferrer" aria-label="Open survey"><ExternalLink className="size-4" /></a>
          </div>
        </div>

        <form onSubmit={sendLink} className="space-y-2 border-t border-line pt-5" noValidate>
          <p className="font-semibold text-ink">Send survey link</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <input type="email" className="input" placeholder="Email address" aria-label="Email address" value={link.email} onChange={(e) => setLink({ ...link, email: e.target.value })} />
            <input className="input" placeholder="Name (optional)" aria-label="Name (optional)" value={link.name} onChange={(e) => setLink({ ...link, name: e.target.value })} />
          </div>
          <Button type="submit" loading={busy === "send"} disabled={!s.active || !link.email.trim()}><Send className="size-4" /> Send survey link</Button>
          {lastSend && (
            <p className="flex flex-wrap items-center gap-2 text-[13px]">Sent to {lastSend.email}: <DeliveryBadge status={lastSend.status} deliveryStatus={lastSend.deliveryStatus} />{lastSend.error && <span className="text-crisis">{lastSend.error}</span>}</p>
          )}
          <p className="text-[12.5px] text-muted">Optional: the link works without it. Last sent {when(s.lastIndividualSendAt)}.</p>
        </form>

        <div className="space-y-3 border-t border-line pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-semibold text-ink">Automatic emails</p>
            {a.enabled ? <Badge tone="success" dot>On</Badge> : <Badge>{a.paused ? "Paused" : "Off"}</Badge>}
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <Field label="Every (days)" className="w-32" error={!intervalValid ? "1–365" : undefined}>
              {(p) => <input {...p} inputMode="numeric" className="input" value={interval} onChange={(e) => setIntervalDays(e.target.value)} />}
            </Field>
            {a.enabled ? (
              <>
                <Button variant="secondary" loading={busy === "auto"} disabled={!intervalValid || Number(interval) === a.intervalDays} onClick={() => saveAutomation(true)}>Save interval</Button>
                <Button variant="secondary" loading={busy === "auto"} onClick={() => saveAutomation(false)}>Pause</Button>
              </>
            ) : (
              <Button loading={busy === "auto"} disabled={!intervalValid || !s.active} onClick={() => setConfirmOn(true)}><CalendarClock className="size-4" /> {a.paused ? "Resume" : "Turn on"}</Button>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-[13.5px]">
            <dt className="text-muted">Last automatic send</dt><dd className="m-0">{when(a.lastSentAt)}</dd>
            <dt className="text-muted">Next scheduled send</dt><dd className="m-0">{a.enabled ? when(a.nextSendAt) : "—"}</dd>
            <dt className="text-muted">Recipients</dt><dd className="m-0">{a.recipients.eligible} on the list{a.recipients.unsubscribed ? ` · ${a.recipients.unsubscribed} unsubscribed` : ""}</dd>
          </dl>
          <p className="text-[12.5px] text-muted">Sends to the {s.type} list on the <Link to="/admin/recipients" className="font-semibold text-brand">Recipients</Link> page. Unsubscribed or bounced addresses are skipped, and nobody gets two emails in one cycle.</p>
        </div>
      </div>

      <ConfirmModal open={confirmOn} onClose={() => setConfirmOn(false)} onConfirm={() => saveAutomation(true)} loading={busy === "auto"}
        title={a.paused ? "Resume automatic emails?" : "Turn on automatic emails?"} confirmLabel={a.paused ? "Resume" : "Turn on"}>
        {a.recipients.eligible} {s.type === "employee" ? "employees" : "clients"} on the list will get a survey email {a.paused && a.nextSendAt ? "when the next send is due" : "within a few minutes"}, then every {interval} days. You'll be asked for your password.
      </ConfirmModal>
      {history && <HistoryModal type={s.type} onClose={() => setHistory(false)} />}
    </Panel>
  );
}

export default function Surveys() {
  const { data, loading, error, reload } = useAsync(() => api.get("/admin/management"), []);
  return (
    <>
      <PageHeader eyebrow="Manage" title="Surveys" description="Turn each survey on or off, share its public link, send it to someone, and schedule automatic emails." />
      {error ? <ErrorState error={error} onRetry={reload} /> : loading && !data ? <LoadingBlock rows={8} /> : (
        <div className="grid gap-6 xl:grid-cols-2">
          {data.surveys.map((s) => <SurveyCard key={s.type} s={s} reload={reload} />)}
        </div>
      )}
    </>
  );
}
