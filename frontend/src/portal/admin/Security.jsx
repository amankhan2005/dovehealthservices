// Account & security: change password, session limits and two-factor sign-in. Opened from
// the sidebar's user card and the top bar's avatar. AdminLayout also shows the password panel
// as the mandatory first step after signing in with a temporary password, and the two-factor
// panel as a set-up step when two-factor sign-in is required by policy.
import { useMemo, useState } from "react";
import { Copy, KeyRound, ShieldCheck, Smartphone } from "lucide-react";
import { api } from "../lib/api";
import { generateQrMatrix } from "../../components/employee/qrEncoder"; // shared with the website's employee page
import { useAuth } from "./AuthContext";
import { PasswordInput, PasswordRules } from "./PasswordFields";
import { Badge, Button, ErrorState, Field, Modal, Notice, Panel, useToast } from "../components/ui";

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
export function TwoFactorPanel() {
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
          {policy?.twoFactorSetupRequired && <Notice tone="warn">Two-factor sign-in is required for every admin account on this server. Set it up to continue.</Notice>}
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

// Change your own password. `firstLogin`: replacing a temporary password (can't be skipped).
export function ChangePasswordPanel({ firstLogin = false, onDone }) {
  const { changePassword } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const mismatch = form.confirm && form.next !== form.confirm;

  async function submit(e) {
    e.preventDefault();
    setError(null);
    if (!form.current || !form.next) return setError({ message: "Fill in every field." });
    if (form.next !== form.confirm) return setError({ message: "The new passwords don't match.", errors: { confirmPassword: "Doesn't match the new password." } });
    setBusy(true);
    try {
      await changePassword(form.current, form.next, form.confirm);
      setForm({ current: "", next: "", confirm: "" });
      toast(firstLogin ? "Password set. Welcome to the Admin Panel." : "Password changed. Your other sessions were signed out.");
      onDone?.();
    } catch (err) {
      setError(err);
      // Clear the current password only when it was wrong (not for a too-weak new password).
      if (err.errors?.currentPassword) setForm((f) => ({ ...f, current: "" }));
    } finally {
      setBusy(false);
    }
  }

  const fieldErr = error?.errors || {};
  return (
    <Panel title={firstLogin ? "Choose your password" : "Change password"} actions={<KeyRound className="size-4 text-muted" aria-hidden="true" />}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {firstLogin && <Notice tone="info">You signed in with a temporary password. Choose your own password to continue. The temporary password stops working once you do.</Notice>}
        <Field label={firstLogin ? "Temporary password" : "Current password"} error={fieldErr.currentPassword}>
          {(p) => <PasswordInput id={p.id} describedBy={p["aria-describedby"]} invalid={p["aria-invalid"]} autoComplete="current-password" autoFocus value={form.current} onChange={set("current")} />}
        </Field>
        <Field label="New password" error={fieldErr.newPassword}>
          {(p) => <PasswordInput id={p.id} describedBy={p["aria-describedby"]} invalid={p["aria-invalid"]} autoComplete="new-password" value={form.next} onChange={set("next")} />}
        </Field>
        <PasswordRules value={form.next} />
        <Field label="Confirm new password" error={fieldErr.confirmPassword || (mismatch ? "Doesn't match the new password." : undefined)}>
          {(p) => <PasswordInput id={p.id} describedBy={p["aria-describedby"]} invalid={p["aria-invalid"]} autoComplete="new-password" value={form.confirm} onChange={set("confirm")} />}
        </Field>
        {error && !Object.keys(fieldErr).length && <ErrorState error={error} compact />}
        {!firstLogin && <p className="text-[12.5px] text-muted">Changing your password signs you out everywhere else.</p>}
        <Button type="submit" loading={busy}><KeyRound className="size-4" /> {firstLogin ? "Set password and continue" : "Change password"}</Button>
      </form>
    </Panel>
  );
}

export function SecurityDialog({ open, onClose }) {
  const { user, policy } = useAuth();
  if (!open) return null;
  return (
    <Modal open={open} onClose={onClose} size="lg" title="Account & security" description={`Signed in as ${user?.email || ""}`}>
      <div className="grid gap-5">
        <div className="rounded-xl border border-line bg-paper p-4 text-[13.5px]">
          <p className="mb-1.5 flex items-center gap-2 font-semibold text-ink"><ShieldCheck className="size-4 text-brand" aria-hidden="true" /> Session</p>
          <p>Sessions end after {policy?.sessionIdleMinutes || 30} minutes of inactivity or {policy?.sessionHours || 8} hours. Sensitive actions (full contact details, exports, permanent deletion, account changes) ask for your password each time.</p>
        </div>
        <ChangePasswordPanel />
        <TwoFactorPanel />
      </div>
    </Modal>
  );
}
