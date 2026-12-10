import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Copy, KeyRound, ShieldCheck, Smartphone } from "lucide-react";
import { api } from "../lib/api";
import { generateQrMatrix } from "../../components/employee/qrEncoder"; // shared with the website's employee page
import { useAuth } from "./AuthContext";
import { PageHeader } from "./AdminLayout";
import { Badge, Button, ErrorState, Field, Notice, Panel, useToast } from "../components/ui";

function QrCode({ value, size = 184 }) {
  const matrix = useMemo(() => {
    try {
      return generateQrMatrix(value);
    } catch {
      return null;
    }
  }, [value]);
  if (!matrix) return null;
  const quiet = 4;
  const dim = matrix.length + quiet * 2;
  const path = matrix.flatMap((row, r) => row.map((on, c) => (on ? `M${c + quiet} ${r + quiet}h1v1h-1z` : null))).filter(Boolean).join("");
  return (
    <svg viewBox={`0 0 ${dim} ${dim}`} width={size} height={size} role="img" aria-label="QR code for your authenticator app" shapeRendering="crispEdges" className="rounded-md border border-line bg-white">
      <rect width={dim} height={dim} fill="#fff" />
      <path d={path} fill="#0f2540" />
    </svg>
  );
}

// Two-factor sign-in with an authenticator app (Google/Microsoft Authenticator, 1Password…).
function TwoFactorPanel() {
  const { user, setUser, policy } = useAuth();
  const toast = useToast();
  // idle → password → scan → codes ; or idle → disable
  const [step, setStep] = useState("idle");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState(null);
  const [recovery, setRecovery] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const enabled = user.twoFactorEnabled;

  const run = async (fn) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };
  const reset = () => {
    setStep("idle");
    setPassword("");
    setCode("");
    setSetup(null);
    setError(null);
  };

  const begin = (e) => {
    e.preventDefault();
    run(async () => {
      setSetup(await api.post("/auth/2fa/setup", { password }));
      setPassword("");
      setStep("scan");
    });
  };
  const confirm = (e) => {
    e.preventDefault();
    run(async () => {
      const res = await api.post("/auth/2fa/enable", { code: code.trim() });
      setRecovery(res.recoveryCodes);
      setUser(res.user);
      setCode("");
      setStep("codes");
    });
  };
  const turnOff = (e) => {
    e.preventDefault();
    run(async () => {
      const res = await api.post("/auth/2fa/disable", { password, code: code.trim() });
      setUser(res.user);
      reset();
      toast("Two-factor sign-in turned off.");
    });
  };

  return (
    <Panel title="Two-factor sign-in" actions={enabled ? <Badge tone="success" dot>On</Badge> : <Badge>Off</Badge>}>
      {step === "idle" && (
        <div className="space-y-4 text-[14px]">
          <p>
            {enabled
              ? "Signing in needs your password and a code from your authenticator app."
              : "Add a second step to signing in: a 6-digit code from an authenticator app on your phone (for example Google Authenticator, Microsoft Authenticator or 1Password)."}
          </p>
          {policy?.twoFactorSetupRequired && <Notice tone="warn">Two-factor sign-in is required for Super Admins. Set it up to continue.</Notice>}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => setStep("password")}><Smartphone className="size-4" /> {enabled ? "Set up on a new phone" : "Set up two-factor sign-in"}</Button>
            {enabled && !policy?.twoFactorRequired && <Button size="sm" variant="secondary" onClick={() => setStep("disable")}>Turn off</Button>}
          </div>
        </div>
      )}

      {step === "password" && (
        <form onSubmit={begin} className="space-y-4" noValidate>
          <Field label="Confirm your password" error={error?.errors?.password}>
            {(p) => <input {...p} type="password" autoComplete="current-password" autoFocus className="input" value={password} onChange={(e) => setPassword(e.target.value)} />}
          </Field>
          {error && !error.errors?.password && <ErrorState error={error} compact />}
          <div className="flex gap-2"><Button type="submit" size="sm" loading={busy}>Continue</Button><Button type="button" size="sm" variant="secondary" onClick={reset}>Cancel</Button></div>
        </form>
      )}

      {step === "scan" && setup && (
        <form onSubmit={confirm} className="space-y-4 text-[14px]" noValidate>
          <p>1. In your authenticator app, add an account and scan this code.</p>
          <QrCode value={setup.otpauthUri} />
          <p className="text-[13px] text-muted">Can't scan? Enter this key instead (time-based):</p>
          <code className="block break-all rounded bg-paper px-3 py-2 text-[14px] font-semibold tracking-[0.12em] text-ink">{setup.secret.match(/.{1,4}/g).join(" ")}</code>
          <Field label="2. Enter the 6-digit code the app shows" error={error?.errors?.code}>
            {(p) => <input {...p} inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="input max-w-[12rem] tracking-[0.2em]" value={code} onChange={(e) => setCode(e.target.value)} />}
          </Field>
          {error && !error.errors?.code && <ErrorState error={error} compact />}
          <div className="flex gap-2"><Button type="submit" size="sm" loading={busy}><ShieldCheck className="size-4" /> Turn on</Button><Button type="button" size="sm" variant="secondary" onClick={reset}>Cancel</Button></div>
        </form>
      )}

      {step === "codes" && recovery && (
        <div className="space-y-4 text-[14px]">
          <Notice tone="warn">Save these recovery codes somewhere safe (a password manager). Each works once if you lose your phone. They won't be shown again.</Notice>
          <ul className="grid grid-cols-2 gap-1.5 font-mono text-[14px] text-ink">{recovery.map((c) => <li key={c}>{c}</li>)}</ul>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => navigator.clipboard.writeText(recovery.join("\n")).then(() => toast("Copied."))}><Copy className="size-4" /> Copy</Button>
            <Button size="sm" onClick={() => { setRecovery(null); reset(); toast("Two-factor sign-in is on."); }}>I've saved them</Button>
          </div>
        </div>
      )}

      {step === "disable" && (
        <form onSubmit={turnOff} className="space-y-4" noValidate>
          <Field label="Password" error={error?.errors?.password}>
            {(p) => <input {...p} type="password" autoComplete="current-password" autoFocus className="input" value={password} onChange={(e) => setPassword(e.target.value)} />}
          </Field>
          <Field label="Code from your app (or a recovery code)" error={error?.errors?.code}>
            {(p) => <input {...p} inputMode="numeric" autoComplete="one-time-code" maxLength={20} className="input max-w-[14rem]" value={code} onChange={(e) => setCode(e.target.value)} />}
          </Field>
          {error && !error.errors?.password && !error.errors?.code && <ErrorState error={error} compact />}
          <div className="flex gap-2"><Button type="submit" size="sm" variant="danger" loading={busy}>Turn off</Button><Button type="button" size="sm" variant="secondary" onClick={reset}>Cancel</Button></div>
        </form>
      )}
    </Panel>
  );
}

export default function Account() {
  const { user, setUser, permissions, policy } = useAuth();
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
      if (forced && !policy?.twoFactorSetupRequired) navigate("/admin", { replace: true });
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
          <p className="mt-5 text-[13px] text-muted">
            Sessions end after {policy?.sessionIdleMinutes || 30} minutes of inactivity or {policy?.sessionHours || 8} hours, whichever comes first.
            Showing full contact details, exporting them and changing admin accounts ask for your password each time.
          </p>
        </Panel>
        {!forced && <TwoFactorPanel />}
      </div>
    </>
  );
}
