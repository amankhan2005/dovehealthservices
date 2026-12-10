import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "./AuthContext";
import { PageHeader } from "./AdminLayout";
import { Button, ErrorState, Field, Notice, Panel, useToast } from "../components/ui";

export default function Account() {
  const { user, setUser, permissions } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const forced = user.mustChangePassword;

  async function submit(e) {
    e.preventDefault();
    setErrors({});
    setError(null);
    if (form.newPassword !== form.confirm) return setErrors({ confirm: "The passwords don't match." });
    setSaving(true);
    try {
      const res = await api.post("/auth/change-password", { currentPassword: form.currentPassword, newPassword: form.newPassword });
      setUser(res.user);
      setForm({ currentPassword: "", newPassword: "", confirm: "" });
      toast("Password changed. Other sessions have been signed out.");
      if (forced) navigate("/admin", { replace: true });
    } catch (err) {
      setErrors(err.errors || {});
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="Account" title={forced ? "Set your password" : "Your account"} />
      {forced && <Notice tone="warn" className="mb-6">You signed in with a temporary password. Choose a new one to continue.</Notice>}
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Change password">
          <form onSubmit={submit} className="space-y-4" noValidate>
            <Field label={forced ? "Temporary password" : "Current password"} error={errors.currentPassword}>
              {(p) => <input {...p} type="password" autoComplete="current-password" className="input" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />}
            </Field>
            <Field label="New password" error={errors.newPassword} hint="At least 12 characters, with letters and numbers. A short passphrase works well.">
              {(p) => <input {...p} type="password" autoComplete="new-password" className="input" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />}
            </Field>
            <Field label="Confirm new password" error={errors.confirm}>
              {(p) => <input {...p} type="password" autoComplete="new-password" className="input" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />}
            </Field>
            {error && !Object.keys(errors).length && <ErrorState error={error} compact />}
            <Button type="submit" loading={saving}><KeyRound className="size-4" /> Update password</Button>
          </form>
        </Panel>
        <Panel title="Access">
          <dl className="space-y-3 text-[14px]">
            <div><dt className="text-muted">Name</dt><dd className="m-0 font-semibold text-ink">{user.name}</dd></div>
            <div><dt className="text-muted">Email</dt><dd className="m-0 font-semibold text-ink">{user.email}</dd></div>
            <div><dt className="text-muted">Permissions</dt><dd className="m-0 mt-1 flex flex-wrap gap-1.5">{permissions.map((p) => <code key={p} className="rounded bg-paper px-1.5 py-0.5 text-[12px]">{p}</code>)}</dd></div>
          </dl>
          <p className="mt-5 text-[13px] text-muted">Sessions end after 60 minutes of inactivity or 8 hours, whichever comes first.</p>
        </Panel>
      </div>
    </>
  );
}
