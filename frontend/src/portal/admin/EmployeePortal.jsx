import { useState } from "react";
import { AlertTriangle, CheckCircle2, ExternalLink, Eye, Pencil, ShieldCheck, UserX, UserCheck } from "lucide-react";
import { api, qs } from "../lib/api";
import { fmtDate, fmtDateTime, fmtNum, fmtRating } from "../lib/format";
import { Badge, Button, Drawer, EmptyState, ErrorState, LoadingBlock, Modal, Notice, Pagination, Panel, Toggle, useAsync, useToast } from "../components/ui";
import { PageHeader } from "./AdminLayout";
import { useAuth } from "./AuthContext";

const STATUS_BADGE = {
  available: ["success", "Available"],
  cooldown: ["warn", "Waiting"],
  completed: ["brand", "Completed"],
  not_open: ["neutral", "Not open"],
  closed: ["neutral", "Closed"],
  inactive: ["neutral", "Off"],
};

const TABS = [
  ["forms", "Forms"],
  ["submissions", "Submissions"],
  ["employees", "Employees"],
];

function calendar(ymd) {
  if (!ymd) return "—";
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" });
}

// ---------------------------------------------------------------- set-up status

function SetupStatus({ data }) {
  const c = data.config;
  if (c.enabled) {
    return (
      <Notice tone="success" icon={CheckCircle2} className="mb-6">
        <p className="font-semibold">Employee sign-in is on.</p>
        <p className="mt-1">
          Staff sign in at the employee portal, <span className="font-semibold">{c.portalUrl}</span>, with a Google account on {c.allowedDomains.map((d) => `@${d}`).join(", ")}
          {c.requireWorkspace ? " managed by your Google Workspace" : ""}. Cool-downs end at midnight ({c.timeZone}).
        </p>
      </Notice>
    );
  }
  return (
    <Notice tone="warn" icon={AlertTriangle} className="mb-6">
      <p className="font-semibold">Employee sign-in is off until it's configured on the server.</p>
      <ul className="mt-2 list-disc space-y-0.5 pl-5">
        {c.problems.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      <p className="mt-2">Forms can be prepared now; staff can sign in once the settings above are in place.</p>
    </Notice>
  );
}

// ---------------------------------------------------------------- forms

function FormEditor({ form, onClose, onSaved }) {
  const toast = useToast();
  // datetime-local inputs work in the browser's local time.
  const toLocal = (d) => {
    if (!d) return "";
    const dt = new Date(d);
    return new Date(dt.getTime() - dt.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  };
  const [v, setV] = useState({
    name: form.name,
    description: form.description,
    recurrence: form.recurrence,
    cooldownDays: form.cooldownDays,
    opensAt: toLocal(form.opensAt),
    closesAt: toLocal(form.closesAt),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await api.patch(`/admin/employee-portal/forms/${form.key}`, {
        name: v.name,
        description: v.description,
        recurrence: v.recurrence,
        cooldownDays: Number(v.cooldownDays),
        opensAt: v.opensAt ? new Date(v.opensAt).toISOString() : null,
        closesAt: v.closesAt ? new Date(v.closesAt).toISOString() : null,
      });
      toast("Form updated.");
      onSaved();
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Edit ${form.name}`}
      description="Questions are managed on the Questions page (Employee survey)."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={save} loading={saving} disabled={v.name.trim().length < 2}>Save changes</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label htmlFor="ef-name" className="field-label">Name</label>
          <input id="ef-name" className="input" maxLength={120} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
        </div>
        <div>
          <label htmlFor="ef-desc" className="field-label">Description</label>
          <textarea id="ef-desc" className="input min-h-24" maxLength={1000} value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="ef-rec" className="field-label">Submissions</label>
            <select id="ef-rec" className="input" value={v.recurrence} onChange={(e) => setV({ ...v, recurrence: e.target.value })}>
              <option value="recurring">Recurring</option>
              <option value="once">Once only</option>
            </select>
          </div>
          {v.recurrence === "recurring" && (
            <div>
              <label htmlFor="ef-days" className="field-label">Once every (days)</label>
              <input id="ef-days" type="number" min={1} max={365} className="input" value={v.cooldownDays} onChange={(e) => setV({ ...v, cooldownDays: e.target.value })} />
            </div>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="ef-open" className="field-label">Opens (optional)</label>
            <input id="ef-open" type="datetime-local" className="input" value={v.opensAt} onChange={(e) => setV({ ...v, opensAt: e.target.value })} />
          </div>
          <div>
            <label htmlFor="ef-close" className="field-label">Closes (optional)</label>
            <input id="ef-close" type="datetime-local" className="input" value={v.closesAt} onChange={(e) => setV({ ...v, closesAt: e.target.value })} />
          </div>
        </div>
        {error && <ErrorState error={error} compact />}
      </div>
    </Modal>
  );
}

function Forms({ canManage }) {
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => api.get("/admin/employee-portal/forms"), []);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(null);

  async function toggle(form) {
    setBusy(form.key);
    try {
      await api.patch(`/admin/employee-portal/forms/${form.key}`, { active: !form.active });
      toast(form.active ? `${form.name} switched off.` : `${form.name} switched on.`);
      reload();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(null);
    }
  }

  if (loading) return <Panel><LoadingBlock rows={4} /></Panel>;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {data.forms.map((f) => (
        <Panel
          key={f.key}
          title={f.name}
          subtitle={f.recurrence === "once" ? "One submission per employee" : `Once every ${f.cooldownDays} days per employee`}
          actions={canManage && <Button variant="secondary" size="sm" onClick={() => setEditing(f)}><Pencil className="size-3.5" /> Edit</Button>}
        >
          {f.description && <p className="text-[14px] text-muted">{f.description}</p>}
          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Submissions", fmtNum(f.stats.submissions)],
              ["Last 15 days", fmtNum(f.stats.last15Days)],
              ["Employees", fmtNum(f.stats.employees)],
              ["Avg. rating", fmtRating(f.stats.averageRating)],
            ].map(([k, val]) => (
              <div key={k} className="rounded-xl bg-paper p-3">
                <dt className="text-[12px] text-muted">{k}</dt>
                <dd className="mt-0.5 text-[20px] font-semibold text-ink">{val}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <Toggle
              checked={f.active}
              disabled={!canManage || busy === f.key}
              onChange={() => toggle(f)}
              label={f.active ? "Open to employees" : "Switched off"}
              description={f.active ? "Shown on every employee's dashboard." : "Hidden from employees; nothing is deleted."}
            />
            {f.surveyActive === false && (
              <Badge tone="warn">Survey switched off on the Surveys page — employees can't open it</Badge>
            )}
            <p className="text-[12.5px] text-muted">
              Questions: {f.questionSet === "employee" ? "Employee survey" : f.questionSet}
              {f.stats.lastSubmittedAt ? ` · last ${fmtDate(f.stats.lastSubmittedAt)}` : ""}
            </p>
          </div>
          {(f.opensAt || f.closesAt) && (
            <p className="mt-3 text-[12.5px] text-muted">
              {f.opensAt ? `Opens ${fmtDateTime(f.opensAt)}` : ""}
              {f.opensAt && f.closesAt ? " · " : ""}
              {f.closesAt ? `Closes ${fmtDateTime(f.closesAt)}` : ""}
            </p>
          )}
        </Panel>
      ))}
      {editing && (
        <FormEditor
          form={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------- submissions

function SubmissionDrawer({ id, onClose }) {
  const { data, loading, error, reload } = useAsync(() => api.get(`/admin/employee-portal/submissions/${id}`), [id]);
  const s = data?.submission;
  return (
    <Drawer open onClose={onClose} title={s ? s.formName : "Submission"} subtitle={s ? `Submitted ${fmtDateTime(s.submittedAt)}` : undefined}>
      {loading && <LoadingBlock rows={6} />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {s && (
        <div className="space-y-5">
          <div className="rounded-xl border border-line p-4">
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">Verified employee</p>
            <p className="mt-1 text-[15px] font-semibold text-ink">{s.employee?.name || "—"}</p>
            <p className="break-all text-[13.5px] text-ink-2">{s.employee?.email}</p>
            <p className="mt-2 inline-flex items-center gap-1 text-[12px] text-success">
              <ShieldCheck className="size-3.5" /> Signed in with Google; opening this was recorded in the audit log
            </p>
          </div>
          {!s.response ? (
            <Notice tone="paper">The stored answers for this submission were deleted.</Notice>
          ) : (
            <>
              <ol className="space-y-3">
                {s.response.answers.map((a, i) => (
                  <li key={i} className="rounded-xl bg-paper p-4">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">{a.category}</p>
                    <p className="mt-1 text-[14px] font-semibold text-ink">{a.prompt}</p>
                    <p className="mt-1 text-[14px] text-ink-2">{a.type === "rating" ? `${a.value} / 5` : (a.labels || [].concat(a.value)).join(", ")}</p>
                  </li>
                ))}
              </ol>
              {s.response.comment && (
                <div>
                  <p className="field-label">Comment</p>
                  <p className="whitespace-pre-wrap rounded-xl border border-line p-4 text-[14px] text-ink-2">{s.response.comment}</p>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </Drawer>
  );
}

function Submissions({ forms }) {
  const [form, setForm] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const { data, loading, error, reload } = useAsync(() => api.get(`/admin/employee-portal/submissions${qs({ form, page })}`), [form, page]);

  return (
    <Panel
      title="Submissions"
      subtitle="Every employee portal submission, linked to the employee's verified Google account. Earlier cycles are always kept. Responses sent before the portal (public link) are on the Employee feedback page."
      actions={
        <select aria-label="Filter by form" className="input h-9 min-h-9 w-auto py-1 text-[13.5px]" value={form} onChange={(e) => { setForm(e.target.value); setPage(1); }}>
          <option value="">All forms</option>
          {forms.map((f) => (
            <option key={f.key} value={f.key}>{f.name}</option>
          ))}
        </select>
      }
      bodyClassName="p-0"
    >
      {loading && <LoadingBlock rows={5} />}
      {error && <div className="p-5"><ErrorState error={error} onRetry={reload} /></div>}
      {data && data.items.length === 0 && <EmptyState title="No submissions yet">Submissions appear here as employees complete surveys in the employee portal.</EmptyState>}
      {data && data.items.length > 0 && (
        <>
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Form</th>
                  <th>Submitted</th>
                  <th>Avg. rating</th>
                  <th>Next eligible</th>
                  <th><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <p className="font-semibold text-ink">{s.employee?.name || "—"}</p>
                      <p className="text-[12.5px] text-muted">{s.employee?.email}</p>
                    </td>
                    <td>{s.formName}</td>
                    <td>{fmtDateTime(s.submittedAt)}</td>
                    <td>{fmtRating(s.ratingAverage)}</td>
                    <td>
                      {s.employeeStatus === "cooldown" ? calendar(s.employeeNextEligibleDate) : s.employeeStatus ? <Badge tone={STATUS_BADGE[s.employeeStatus]?.[0]}>{STATUS_BADGE[s.employeeStatus]?.[1]}</Badge> : "—"}
                    </td>
                    <td className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => setOpen(s.id)} disabled={!s.responseAvailable} aria-label={`Open ${s.formName} from ${s.employee?.name || "employee"}`}>
                        <Eye className="size-4" /> View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-line p-4">
            <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} label="submissions" />
          </div>
        </>
      )}
      {open && <SubmissionDrawer id={open} onClose={() => setOpen(null)} />}
    </Panel>
  );
}

// ---------------------------------------------------------------- employees

function Employees({ canManage, canReveal }) {
  const toast = useToast();
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [revealed, setRevealed] = useState({});
  const [reveal, setReveal] = useState({ open: false, e: null, reason: "", loading: false, error: null });
  const [access, setAccess] = useState(null);
  const { data, loading, error, reload } = useAsync(() => api.get(`/admin/employee-portal/employees${qs({ q: query, page })}`), [query, page]);

  async function doReveal() {
    setReveal((s) => ({ ...s, loading: true, error: null }));
    try {
      const res = await api.post(`/admin/employee-portal/employees/${reveal.e.id}/reveal-email`, { reason: reveal.reason });
      setRevealed((r) => ({ ...r, [reveal.e.id]: res.email }));
      setReveal({ open: false, e: null, reason: "", loading: false, error: null });
    } catch (err) {
      setReveal((s) => ({ ...s, loading: false, error: err }));
    }
  }

  async function setActive(e, active) {
    try {
      await api.patch(`/admin/employee-portal/employees/${e.id}`, { active });
      toast(active ? `${e.name} can sign in again.` : `${e.name} has been signed out and can no longer sign in.`);
      setAccess(null);
      reload();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  return (
    <Panel
      title="Employees"
      subtitle="Staff who have signed in with a verified company Google account."
      actions={
        <form onSubmit={(ev) => { ev.preventDefault(); setQuery(q); setPage(1); }} className="flex gap-2">
          <input aria-label="Search by name" className="input h-9 min-h-9 w-48 py-1 text-[13.5px]" placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} />
          <Button type="submit" variant="secondary" size="sm">Search</Button>
        </form>
      }
      bodyClassName="p-0"
    >
      {loading && <LoadingBlock rows={5} />}
      {error && <div className="p-5"><ErrorState error={error} onRetry={reload} /></div>}
      {data && data.items.length === 0 && <EmptyState title="No employees yet">Employees appear here after their first sign-in.</EmptyState>}
      {data && data.items.length > 0 && (
        <>
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Forms</th>
                  <th>Last sign-in</th>
                  <th>Access</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((e) => (
                  <tr key={e.id}>
                    <td>
                      <p className="font-semibold text-ink">{e.name}</p>
                      <p className="break-all text-[12.5px] text-muted">
                        {revealed[e.id] || e.email}{" "}
                        {!revealed[e.id] && canReveal && (
                          <button type="button" className="font-semibold text-brand underline-offset-4 hover:underline" onClick={() => setReveal({ open: true, e, reason: "", loading: false, error: null })}>
                            Show
                          </button>
                        )}
                      </p>
                    </td>
                    <td>
                      {e.forms.length === 0 ? (
                        <span className="text-muted">No submissions</span>
                      ) : (
                        <ul className="space-y-1">
                          {e.forms.map((f) => (
                            <li key={f.formKey} className="flex flex-wrap items-center gap-2 text-[13px]">
                              <span className="font-medium text-ink">{f.formName}</span>
                              <Badge tone={STATUS_BADGE[f.status]?.[0]}>{f.status === "cooldown" ? `Next ${calendar(f.nextEligibleDate)}` : STATUS_BADGE[f.status]?.[1]}</Badge>
                              <span className="text-muted">({f.submissionCount})</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td>{fmtDateTime(e.lastLoginAt)}</td>
                    <td>
                      {e.active ? <Badge tone="success" dot>Active</Badge> : <Badge tone="danger" dot>Switched off</Badge>}
                      {canManage && (
                        <button type="button" className="ml-2 text-[12.5px] font-semibold text-brand underline-offset-4 hover:underline" onClick={() => setAccess(e)}>
                          {e.active ? "Switch off" : "Restore"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-line p-4">
            <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} label="employees" />
          </div>
        </>
      )}

      <Modal
        open={reveal.open}
        onClose={() => setReveal((s) => ({ ...s, open: false }))}
        size="sm"
        title="Show full email address"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReveal((s) => ({ ...s, open: false }))}>Cancel</Button>
            <Button onClick={doReveal} loading={reveal.loading} disabled={reveal.reason.trim().length < 3}>Show email</Button>
          </>
        }
      >
        <p className="mb-3 text-[14px] text-muted">You'll be asked for your password. The reason is recorded in the audit log.</p>
        <label htmlFor="emp-reveal-reason" className="field-label">Reason</label>
        <input id="emp-reveal-reason" className="input" maxLength={200} value={reveal.reason} onChange={(e) => setReveal((s) => ({ ...s, reason: e.target.value }))} />
        {reveal.error && <div className="mt-3"><ErrorState error={reveal.error} compact /></div>}
      </Modal>

      <Modal
        open={!!access}
        onClose={() => setAccess(null)}
        size="sm"
        title={access?.active ? `Switch off ${access?.name}?` : `Restore ${access?.name}?`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAccess(null)}>Cancel</Button>
            <Button variant={access?.active ? "danger" : "primary"} onClick={() => setActive(access, !access.active)}>
              {access?.active ? <><UserX className="size-4" /> Switch off</> : <><UserCheck className="size-4" /> Restore access</>}
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-muted">
          {access?.active
            ? "They're signed out straight away and can't sign in to the employee portal. Their past submissions are kept."
            : "They'll be able to sign in with their company Google account again."}
        </p>
      </Modal>
    </Panel>
  );
}

// ---------------------------------------------------------------- page

export default function EmployeePortal() {
  const { can } = useAuth();
  const [tab, setTab] = useState("forms");
  const overview = useAsync(() => api.get("/admin/employee-portal/overview"), []);
  const forms = useAsync(() => api.get("/admin/employee-portal/forms"), []);
  const counts = overview.data?.counts;

  return (
    <div>
      <PageHeader
        eyebrow="Employee portal"
        title="Employee portal"
        description="employee.dovehealthservices.com — staff sign in with their company Google account to see their forms and surveys. Each survey has its own submission rule."
        actions={
          overview.data?.config.enabled && (
            <a href={overview.data.config.portalUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
              Open employee portal <ExternalLink className="size-4" />
            </a>
          )
        }
      />
      {overview.error && <ErrorState error={overview.error} onRetry={overview.reload} />}
      {overview.data && <SetupStatus data={overview.data} />}

      {counts && (
        <dl className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            ["Employees signed in", counts.employees],
            ["With access", counts.activeEmployees],
            ["Submissions", counts.submissions],
            ["Last 15 days", counts.submissionsLast15Days],
          ].map(([k, v]) => (
            <div key={k} className="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <dt className="text-[13px] text-muted">{k}</dt>
              <dd className="mt-1 text-[28px] font-semibold tracking-[-0.02em] text-ink">{fmtNum(v)}</dd>
            </div>
          ))}
        </dl>
      )}

      <div role="tablist" aria-label="Employee portal sections" className="mb-5 inline-flex rounded-xl border border-line bg-white p-1">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            role="tab"
            type="button"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`rounded-lg px-4 py-2 text-[14px] font-semibold transition-colors ${tab === key ? "bg-brand text-white shadow-sm" : "text-ink-2 hover:bg-paper"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div role="tabpanel">
        {tab === "forms" && <Forms canManage={can("employee_portal:manage")} />}
        {tab === "submissions" && <Submissions forms={forms.data?.forms || []} />}
        {tab === "employees" && <Employees canManage={can("employee_portal:manage")} canReveal={can("contacts:reveal")} />}
      </div>
    </div>
  );
}
