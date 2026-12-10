import { useEffect, useState } from "react";
import { Eye, FileUp, MoreHorizontal, Pencil, Plus, Search, Trash2, UserCheck, UserX } from "lucide-react";
import { api, qs } from "../lib/api";
import { parseCsv } from "../lib/csv";
import { fmtDate } from "../lib/format";
import { useAuth } from "./AuthContext";
import { PageHeader } from "./AdminLayout";
import { Badge, Button, ConfirmModal, EmptyState, ErrorState, Field, LoadingBlock, Modal, Notice, Pagination, Panel, Toggle, useAsync, useToast } from "../components/ui";

function RecipientForm({ audience, recipient, onClose, onSaved }) {
  const toast = useToast();
  const editing = !!recipient;
  const [form, setForm] = useState({ name: recipient?.name || "", email: "", phone: "", tags: recipient?.tags?.join(", ") || "", active: recipient?.active ?? true });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    setError(null);
    const body = {
      audience,
      name: form.name,
      tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
      active: form.active,
    };
    if (!editing || form.email) body.email = form.email;
    if (!editing || form.phone) body.phone = form.phone;
    try {
      if (editing) await api.put(`/admin/recipients/${recipient.id}`, body);
      else await api.post("/admin/recipients", body);
      toast(editing ? "Recipient updated." : "Recipient added.");
      onSaved();
    } catch (err) {
      setErrors(err.errors || {});
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={editing ? "Edit recipient" : "Add recipient"} description={`${audience === "employee" ? "Employee" : "Client"} list`}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save} loading={saving}>{editing ? "Save" : "Add recipient"}</Button></>}
    >
      <div className="space-y-4">
        <Field label="Full name" required error={errors.name}>{(p) => <input {...p} className="input" maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />}</Field>
        <Field label="Email" required={!editing} error={errors.email} hint={editing ? `Current: ${recipient.email}. Leave blank to keep it.` : undefined}>
          {(p) => <input {...p} type="email" className="input" maxLength={254} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />}
        </Field>
        <Field label="Phone" error={errors.phone} hint={editing ? (recipient.phone ? `Current: ${recipient.phone}. Leave blank to keep it.` : "Optional.") : "Optional. Stored encrypted; not used for invitations."}>
          {(p) => <input {...p} type="tel" className="input" maxLength={30} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />}
        </Field>
        <Field label="Groups" error={errors.tags} hint="Comma-separated, e.g. Clinical, PRP. Campaigns can target groups.">
          {(p) => <input {...p} className="input" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />}
        </Field>
        <Toggle checked={form.active} onChange={(v) => setForm({ ...form, active: v })} label="Active" description="Inactive recipients never receive invitations." />
        {error && !Object.keys(errors).length && <ErrorState error={error} compact />}
      </div>
    </Modal>
  );
}

function ImportModal({ audience, onClose, onDone }) {
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [updateExisting, setUpdateExisting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const parsed = text ? parseCsv(text) : null;
  const missing = parsed && !(parsed.headers.includes("name") && parsed.headers.includes("email"));

  async function onFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_000_000) return setError({ message: "Please use a file smaller than 2 MB." });
    setFileName(file.name);
    setText(await file.text());
    setResult(null);
    setError(null);
  }

  async function submit() {
    setSaving(true);
    setError(null);
    try {
      const res = await api.post("/admin/recipients/import", { audience, rows: parsed.records, updateExisting });
      setResult(res);
      onDone();
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  function template() {
    const blob = new Blob(["name,email,phone,tags\nJane Doe,jane.doe@example.com,410-555-0100,Clinical;PRP\n"], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${audience}-recipients-template.csv`;
    a.click();
  }

  return (
    <Modal open onClose={onClose} size="lg" title="Import recipients" description={`Add people to the ${audience} list from a CSV file`}
      footer={result ? <Button onClick={onClose}>Done</Button> : <>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button onClick={submit} loading={saving} disabled={!parsed?.records.length || missing}>Import {parsed?.records.length ? `${parsed.records.length} rows` : ""}</Button>
      </>}
    >
      {result ? (
        <div className="space-y-4">
          <Notice tone="success">
            {result.created} added · {result.updated} updated · {result.skipped} skipped (already on the list or duplicated in the file)
          </Notice>
          {result.errors.length > 0 && (
            <div>
              <p className="mb-2 text-[14px] font-semibold text-ink">{result.errors.length} rows could not be imported</p>
              <ul className="max-h-48 overflow-auto rounded-md border border-line text-[13px]">
                {result.errors.map((e) => <li key={e.row} className="border-b border-line px-3 py-2 last:border-0">Row {e.row}: {e.message}</li>)}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-[14px]">
            Columns: <code className="rounded bg-paper px-1">name</code>, <code className="rounded bg-paper px-1">email</code>, optional <code className="rounded bg-paper px-1">phone</code> and <code className="rounded bg-paper px-1">tags</code> (separate groups with “;”).{" "}
            <button type="button" className="font-semibold text-brand underline underline-offset-4" onClick={template}>Download a template</button>
          </p>
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed border-line-strong bg-[#fbfaf7] px-6 py-8 text-center hover:border-brand">
            <FileUp className="size-6 text-dove" aria-hidden="true" />
            <span className="text-[14px] font-semibold text-ink">{fileName || "Choose a CSV file"}</span>
            <span className="text-[12.5px] text-muted">Data stays in your browser until you click Import.</span>
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={onFile} />
          </label>
          {parsed && (
            missing ? (
              <ErrorState error={{ message: `The file needs “name” and “email” columns. Found: ${parsed.headers.join(", ") || "none"}.` }} compact />
            ) : (
              <div className="overflow-hidden rounded-md border border-line">
                <p className="border-b border-line bg-[#fbfaf7] px-3 py-2 text-[12.5px] font-semibold text-muted">Preview · {parsed.records.length} rows</p>
                <table className="table text-[13px]">
                  <thead><tr><th>Name</th><th>Email</th><th>Groups</th></tr></thead>
                  <tbody>
                    {parsed.records.slice(0, 5).map((r, i) => <tr key={i}><td>{r.name}</td><td>{r.email}</td><td>{r.tags}</td></tr>)}
                  </tbody>
                </table>
              </div>
            )
          )}
          <Toggle checked={updateExisting} onChange={setUpdateExisting} label="Update people already on the list" description="Otherwise existing emails are skipped." />
          {error && <ErrorState error={error} compact />}
        </div>
      )}
    </Modal>
  );
}

function RowMenu({ r, onEdit, onToggle, onReveal, onDelete, canReveal }) {
  const [open, setOpen] = useState(null); // fixed position of the menu, or null
  useEffect(() => {
    if (!open) return undefined;
    const close = () => setOpen(null);
    window.addEventListener("click", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);
  const item = "flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-[13.5px] hover:bg-paper";
  return (
    <div>
      <Button variant="ghost" size="sm" className="px-2" aria-label={`Actions for ${r.name}`} aria-expanded={!!open} onClick={(e) => {
        e.stopPropagation();
        const rect = e.currentTarget.getBoundingClientRect();
        const below = window.innerHeight - rect.bottom > 200;
        setOpen(open ? null : { left: Math.max(8, rect.right - 192), ...(below ? { top: rect.bottom + 4 } : { bottom: window.innerHeight - rect.top + 4 }) });
      }}>
        <MoreHorizontal className="size-4" />
      </Button>
      {open && (
        <div className="fixed z-30 w-48 overflow-hidden rounded-md border border-line bg-white py-1 shadow-lg" style={open} role="menu">
          <button type="button" role="menuitem" className={item} onClick={onEdit}><Pencil className="size-4" /> Edit</button>
          {canReveal && <button type="button" role="menuitem" className={item} onClick={onReveal}><Eye className="size-4" /> Show contact details</button>}
          <button type="button" role="menuitem" className={item} onClick={onToggle}>{r.active ? <><UserX className="size-4" /> Deactivate</> : <><UserCheck className="size-4" /> Activate</>}</button>
          <button type="button" role="menuitem" className={`${item} text-crisis`} onClick={onDelete}><Trash2 className="size-4" /> Delete</button>
        </div>
      )}
    </div>
  );
}

export default function Recipients() {
  const { can } = useAuth();
  const toast = useToast();
  const [audience, setAudience] = useState("employee");
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [tag, setTag] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [importing, setImporting] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [reveal, setReveal] = useState(null); // {r, reason, result, loading, error}
  const manage = can("recipients:manage");

  useEffect(() => {
    const t = setTimeout(() => { setSearch(q); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [q]);

  const { data, loading, error, reload } = useAsync(
    () => api.get(`/admin/recipients${qs({ audience, q: search, tag, status, page })}`),
    [audience, search, tag, status, page]
  );

  async function toggle(r) {
    try {
      await api.patch(`/admin/recipients/${r.id}/status`, { active: !r.active });
      toast(r.active ? "Recipient deactivated. Pending invitations were cancelled." : "Recipient activated.");
      reload();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function doDelete() {
    try {
      await api.del(`/admin/recipients/${deleting.id}`);
      toast("Recipient deleted.");
      setDeleting(null);
      reload();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function doReveal() {
    setReveal((s) => ({ ...s, loading: true, error: null }));
    try {
      const res = await api.post(`/admin/recipients/${reveal.r.id}/reveal-contact`, { reason: reveal.reason });
      setReveal((s) => ({ ...s, loading: false, result: res }));
    } catch (err) {
      setReveal((s) => ({ ...s, loading: false, error: err }));
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Email campaigns"
        title="Recipients"
        description="Employee and client lists are kept separately. Contact details are stored encrypted and masked here."
        actions={manage && (
          <>
            <Button variant="secondary" size="sm" onClick={() => setImporting(true)}><FileUp className="size-4" /> Import CSV</Button>
            <Button size="sm" onClick={() => setForm({})}><Plus className="size-4" /> Add recipient</Button>
          </>
        )}
      />

      <div className="mb-5 flex rounded-md border border-line-strong bg-white p-0.5 w-fit" role="tablist" aria-label="Audience">
        {["employee", "client"].map((k) => (
          <button key={k} type="button" role="tab" aria-selected={audience === k}
            onClick={() => { setAudience(k); setTag(""); setPage(1); }}
            className={`rounded px-4 py-1.5 text-[13.5px] font-medium ${audience === k ? "bg-brand text-white" : "text-ink-2 hover:bg-paper"}`}>
            {k === "employee" ? "Employees" : "Clients"}
          </button>
        ))}
      </div>

      <Panel bodyClassName="">
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-[1fr_200px_160px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input className="input pl-9" placeholder="Search by name or exact email" aria-label="Search recipients" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select className="input" aria-label="Group" value={tag} onChange={(e) => { setTag(e.target.value); setPage(1); }}>
            <option value="">All groups</option>
            {data?.tags.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select className="input" aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        {data && <p className="border-b border-line bg-[#fbfaf7] px-4 py-2 text-[13px] text-muted">{data.activeCount.toLocaleString()} active {audience === "employee" ? "employees" : "clients"} will receive invitations from campaigns targeting everyone.</p>}

        {error ? (
          <div className="p-4"><ErrorState error={error} onRetry={reload} /></div>
        ) : loading && !data ? (
          <LoadingBlock rows={6} />
        ) : !data.items.length ? (
          <EmptyState title={search || tag || status !== "all" ? "No recipients match" : "No recipients yet"}
            action={manage && !search && <Button size="sm" onClick={() => setImporting(true)}><FileUp className="size-4" /> Import a CSV</Button>}>
            {search || tag ? "Try a different search." : "Add people individually or import a list to start sending invitations."}
          </EmptyState>
        ) : (
          <div className={`overflow-x-auto ${loading ? "opacity-60" : ""}`}>
            <table className="table">
              <thead>
                <tr><th>Name</th><th>Email</th><th>Phone</th><th>Groups</th><th>Last invited</th><th>Last completed</th><th>Status</th>{manage && <th><span className="sr-only">Actions</span></th>}</tr>
              </thead>
              <tbody>
                {data.items.map((r) => (
                  <tr key={r.id}>
                    <td className="font-semibold text-ink">{r.name}</td>
                    <td className="whitespace-nowrap">{r.email}</td>
                    <td className="whitespace-nowrap">{r.phone || <span className="text-muted">—</span>}</td>
                    <td><span className="flex flex-wrap gap-1">{r.tags.map((t) => <Badge key={t}>{t}</Badge>)}</span></td>
                    <td className="whitespace-nowrap">{fmtDate(r.lastInvitedAt)}</td>
                    <td className="whitespace-nowrap">{fmtDate(r.lastCompletedAt)}</td>
                    <td>{r.active ? <Badge tone="success" dot>Active</Badge> : <Badge tone="neutral">Inactive</Badge>}</td>
                    {manage && (
                      <td className="text-right">
                        <RowMenu r={r} canReveal={can("contacts:reveal")} onEdit={() => setForm({ recipient: r })} onToggle={() => toggle(r)}
                          onReveal={() => setReveal({ r, reason: "", result: null })} onDelete={() => setDeleting(r)} />
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} label="recipients" />}
      </Panel>

      {form && <RecipientForm audience={audience} recipient={form.recipient} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload(); }} />}
      {importing && <ImportModal audience={audience} onClose={() => setImporting(false)} onDone={reload} />}
      <ConfirmModal open={!!deleting} onClose={() => setDeleting(null)} onConfirm={doDelete} danger title="Delete recipient?" confirmLabel="Delete">
        {deleting?.name} will be removed from the {audience} list and any pending invitations will be cancelled. Their past survey responses are not affected. To stop invitations but keep the record, deactivate instead.
      </ConfirmModal>
      {reveal && (
        <Modal open onClose={() => setReveal(null)} size="sm" title="Contact details" description={reveal.r.name}
          footer={reveal.result ? <Button onClick={() => setReveal(null)}>Close</Button> : <>
            <Button variant="secondary" onClick={() => setReveal(null)}>Cancel</Button>
            <Button onClick={doReveal} loading={reveal.loading} disabled={reveal.reason.trim().length < 3}>Show</Button>
          </>}
        >
          {reveal.result ? (
            <dl className="space-y-3 text-[14px]">
              <div><dt className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">Email</dt><dd className="m-0 break-all font-medium text-ink">{reveal.result.email}</dd></div>
              <div><dt className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">Phone</dt><dd className="m-0 font-medium text-ink">{reveal.result.phone || "—"}</dd></div>
              <p className="text-[12.5px] text-muted">This access has been recorded in the audit log.</p>
            </dl>
          ) : (
            <>
              <p className="mb-4 text-[14px]">Full contact details are only for a legitimate operational need. Your reason is recorded in the audit log.</p>
              <label htmlFor="r-reason" className="field-label">Reason</label>
              <input id="r-reason" className="input" maxLength={200} value={reveal.reason} onChange={(e) => setReveal((s) => ({ ...s, reason: e.target.value }))} />
              {reveal.error && <div className="mt-3"><ErrorState error={reveal.error} compact /></div>}
            </>
          )}
        </Modal>
      )}
    </>
  );
}
