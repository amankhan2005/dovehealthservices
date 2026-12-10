import { useState } from "react";
import { Copy, KeyRound, Pencil, Plus } from "lucide-react";
import { api } from "../lib/api";
import { fmtDateTime } from "../lib/format";
import { useAuth } from "./AuthContext";
import { PageHeader } from "./AdminLayout";
import { Badge, Button, ConfirmModal, ErrorState, Field, LoadingBlock, Modal, Notice, Panel, Toggle, useAsync, useToast } from "../components/ui";

// There is one admin role: Super Admin (full access). Accounts from the earlier
// multi-role design show as "Old role — no access" until a Super Admin activates them.
const isRetired = (u) => u.role !== "super_admin";

function TempPassword({ value, onClose, email }) {
  const toast = useToast();
  return (
    <Modal open onClose={onClose} size="sm" title="Temporary password" footer={<Button onClick={onClose}>Done</Button>}>
      <p className="mb-4 text-[14px]">Share this with {email} through a secure channel. It is shown only once, and they must choose a new password when they first sign in.</p>
      <div className="flex items-center gap-2 rounded-md border border-line bg-paper px-3 py-2.5">
        <code className="flex-1 break-all text-[15px] font-semibold text-ink">{value}</code>
        <Button variant="ghost" size="sm" className="px-2" aria-label="Copy" onClick={() => navigator.clipboard.writeText(value).then(() => toast("Copied."))}><Copy className="size-4" /></Button>
      </div>
    </Modal>
  );
}

function UserForm({ user, onClose, onSaved }) {
  const editing = !!user;
  const retired = editing && isRetired(user);
  const [form, setForm] = useState({ name: user?.name || "", email: user?.email || "", active: retired ? false : user?.active ?? true });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const res = editing
        ? await api.put(`/admin/users/${user.id}`, { name: form.name, active: form.active })
        : await api.post("/admin/users", { name: form.name, email: form.email });
      onSaved(res);
    } catch (err) {
      setErrors(err.errors || {});
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={editing ? "Edit Super Admin" : "Add Super Admin"}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save} loading={saving}>{editing ? "Save" : "Create account"}</Button></>}
    >
      <div className="space-y-4">
        <Field label="Full name" required error={errors.name}>{(p) => <input {...p} className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />}</Field>
        <Field label="Work email" required error={errors.email} hint={editing ? "Email can't be changed." : undefined}>
          {(p) => <input {...p} type="email" className="input" disabled={editing} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />}
        </Field>
        <Notice tone="paper">Super Admins have full access: all responses, full names and email addresses, exports, campaigns, questions, settings, admin accounts and the audit log. Contact reveals and exports are recorded in the audit log.</Notice>
        {retired && <Notice tone="warn">This account has a role that no longer exists and can't sign in. Turning it on gives this person full Super Admin access.</Notice>}
        {editing && <Toggle checked={form.active} onChange={(v) => setForm({ ...form, active: v })} label="Active" description="Inactive accounts can't sign in. Their sessions end immediately." />}
        {error && !Object.keys(errors).length && <ErrorState error={error} compact />}
      </div>
    </Modal>
  );
}

export default function Users() {
  const { user: me } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => api.get("/admin/users"), []);
  const [form, setForm] = useState(null);
  const [temp, setTemp] = useState(null);
  const [resetting, setResetting] = useState(null);
  const [busy, setBusy] = useState(false);

  async function reset() {
    setBusy(true);
    try {
      const res = await api.post(`/admin/users/${resetting.id}/reset-password`);
      setTemp({ value: res.temporaryPassword, email: resetting.email });
      setResetting(null);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="Administration" title="Super Admin accounts" description="Only active Super Admins listed here can sign in to the dashboard. Employees and clients never have dashboard access."
        actions={<Button size="sm" onClick={() => setForm({})}><Plus className="size-4" /> Add Super Admin</Button>} />
      <Panel bodyClassName="">
        {error ? <div className="p-4"><ErrorState error={error} onRetry={reload} /></div> : loading && !data ? <LoadingBlock /> : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Name</th><th>Role</th><th>Two-factor</th><th>Status</th><th>Last sign-in</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {data.users.map((u) => (
                  <tr key={u.id}>
                    <td><span className="font-semibold text-ink">{u.name}</span>{u.id === me.id && <span className="ml-2 text-[12px] text-muted">(you)</span>}<span className="block text-[12.5px] text-muted">{u.email}</span></td>
                    <td>{isRetired(u) ? <span className="text-muted">Old role — no access</span> : "Super admin"}</td>
                    <td>{u.twoFactorEnabled ? <Badge tone="success">On</Badge> : <span className="text-muted">Off</span>}</td>
                    <td>{isRetired(u) || !u.active ? <Badge>Inactive</Badge> : u.mustChangePassword ? <Badge tone="warn">Awaiting first sign-in</Badge> : <Badge tone="success" dot>Active</Badge>}</td>
                    <td className="whitespace-nowrap">{fmtDateTime(u.lastLoginAt)}</td>
                    <td className="whitespace-nowrap text-right">
                      <Button variant="ghost" size="sm" onClick={() => setForm({ user: u })}><Pencil className="size-4" /> Edit</Button>
                      <Button variant="ghost" size="sm" onClick={() => setResetting(u)}><KeyRound className="size-4" /> Reset password</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <Notice tone="paper" className="mt-4">Keep the number of Super Admin accounts small: each one can see full respondent contact details. Deactivate accounts as soon as someone no longer needs access.</Notice>
      {form && <UserForm user={form.user} onClose={() => setForm(null)} onSaved={(res) => {
        setForm(null);
        reload();
        if (res.temporaryPassword) setTemp({ value: res.temporaryPassword, email: res.user.email });
        else toast("User updated.");
      }} />}
      {temp && <TempPassword value={temp.value} email={temp.email} onClose={() => setTemp(null)} />}
      <ConfirmModal open={!!resetting} onClose={() => setResetting(null)} onConfirm={reset} loading={busy} title="Reset password?" confirmLabel="Reset password">
        {resetting?.name} will be signed out everywhere and given a one-time temporary password. Their two-factor sign-in is turned off too (for a lost phone); they set it up again after signing in.
      </ConfirmModal>
    </>
  );
}
