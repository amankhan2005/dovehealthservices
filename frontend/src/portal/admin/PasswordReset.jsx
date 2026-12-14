// "Forgot password" (request a link) and "Reset password" (the link from the email).
//
// The reset token arrives in the URL fragment (#token=…), which browsers never send to a server
// or in a Referer header. It is read once, removed from the address bar, and kept in memory only.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, KeyRound, MailCheck } from "lucide-react";
import { api } from "../lib/api";
import Logo from "../components/Logo";
import { Button, ErrorState, Field, Notice, Spinner } from "../components/ui";
import { PasswordInput, PasswordRules } from "./PasswordFields";

function Card({ title, intro, children }) {
  return (
    <main className="grid min-h-dvh place-items-center px-5 py-12">
      <div className="anim-fade-up w-full max-w-sm rounded-3xl border border-line/80 bg-white/90 p-7 shadow-[0_30px_60px_-35px_rgba(15,23,42,0.35)] backdrop-blur sm:p-8">
        <Logo className="mb-8 h-10 w-auto" />
        <span className="eyebrow">Dove Health admin</span>
        <h1 className="text-[1.6rem] font-semibold tracking-[-0.02em] text-ink">{title}</h1>
        {intro && <p className="mt-2 text-[14.5px] text-muted">{intro}</p>}
        <div className="mt-7">{children}</div>
        <Link to="/admin/login" className="mt-8 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-brand">
          <ArrowLeft className="size-4" aria-hidden="true" /> Back to sign in
        </Link>
      </div>
    </main>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "Forgot password · Dove Health admin";
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    if (!email.trim()) return setError({ message: "Enter your email." });
    setBusy(true);
    try {
      const res = await api.post("/auth/forgot-password", { email: email.trim() }, { auth: false });
      setSent(res.message);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Forgot your password?" intro={sent ? null : "Enter the email you sign in with. If it belongs to an active Admin Panel account, we'll email a link to choose a new password."}>
      {sent ? (
        <Notice tone="success" icon={MailCheck}>
          <p>{sent}</p>
          <p className="mt-2 text-[13px]">Didn't get it? Check spam, or ask a Super Admin to reset your password.</p>
        </Notice>
      ) : (
        <form onSubmit={submit} className="space-y-5" noValidate>
          <Field label="Email" error={error?.errors?.email}>
            {(p) => <input {...p} type="email" autoComplete="username" autoFocus className="input" value={email} onChange={(e) => setEmail(e.target.value)} />}
          </Field>
          {error && !error.errors?.email && <ErrorState error={error} compact />}
          <Button type="submit" loading={busy} className="w-full"><MailCheck className="size-4" aria-hidden="true" /> Email me a reset link</Button>
        </form>
      )}
    </Card>
  );
}

function readToken() {
  const match = /(?:^#|&)token=([A-Za-z0-9_-]{20,200})/.exec(window.location.hash || "");
  if (window.location.hash) window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  return match?.[1] || null;
}

export function ResetPassword() {
  const [token] = useState(readToken);
  const [state, setState] = useState(token ? "checking" : "invalid"); // checking | ready | invalid | unchecked | done
  const [form, setForm] = useState({ next: "", confirm: "" });
  const [error, setError] = useState(null);
  const [checkError, setCheckError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    document.title = "Reset password · Dove Health admin";
    if (!token) return;
    setState("checking");
    api
      .post("/auth/reset-password/check", { token }, { auth: false })
      .then(() => setState("ready"))
      // Only a link the server rejects is "can't be used"; a rate limit or outage can be retried.
      .catch((err) => {
        if (err.data?.code === "RESET_LINK_INVALID") return setState("invalid");
        setCheckError(err);
        setState("unchecked");
      });
  }, [token, attempt]);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    if (!form.next) return setError({ message: "Enter a new password.", errors: { newPassword: "Enter a new password." } });
    if (form.next !== form.confirm) return setError({ message: "The new passwords don't match.", errors: { confirmPassword: "Doesn't match the new password." } });
    setBusy(true);
    try {
      await api.post("/auth/reset-password", { token, newPassword: form.next, confirmPassword: form.confirm }, { auth: false });
      setState("done");
    } catch (err) {
      if (err.data?.code === "RESET_LINK_INVALID") setState("invalid");
      else setError(err);
    } finally {
      setBusy(false);
    }
  }

  if (state === "checking") {
    return <Card title="Reset your password"><div className="grid place-items-center py-6 text-muted"><Spinner className="size-6" /></div></Card>;
  }
  if (state === "unchecked") {
    return <Card title="Reset your password"><ErrorState error={checkError} onRetry={() => setAttempt((n) => n + 1)} /></Card>;
  }
  if (state === "invalid") {
    return (
      <Card title="This link can't be used">
        <Notice tone="warn">Reset links work once and expire after 15 minutes. This one has expired, was already used, or was replaced by a newer link.</Notice>
        <Link to="/admin/forgot-password" className="btn btn-primary mt-5 w-full">Request a new link</Link>
      </Card>
    );
  }
  if (state === "done") {
    return (
      <Card title="Password changed">
        <Notice tone="success">Your password has been changed and you've been signed out everywhere. Sign in with your new password.</Notice>
        <Link to="/admin/login" className="btn btn-primary mt-5 w-full">Sign in</Link>
      </Card>
    );
  }
  const fieldErr = error?.errors || {};
  const mismatch = form.confirm && form.next !== form.confirm;
  return (
    <Card title="Choose a new password" intro="This also signs you out of every other session.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="New password" error={fieldErr.newPassword}>
          {(p) => <PasswordInput id={p.id} describedBy={p["aria-describedby"]} invalid={p["aria-invalid"]} autoComplete="new-password" autoFocus value={form.next} onChange={(v) => setForm((f) => ({ ...f, next: v }))} />}
        </Field>
        <PasswordRules value={form.next} />
        <Field label="Confirm new password" error={fieldErr.confirmPassword || (mismatch ? "Doesn't match the new password." : undefined)}>
          {(p) => <PasswordInput id={p.id} describedBy={p["aria-describedby"]} invalid={p["aria-invalid"]} autoComplete="new-password" value={form.confirm} onChange={(v) => setForm((f) => ({ ...f, confirm: v }))} />}
        </Field>
        {error && !Object.keys(fieldErr).length && <ErrorState error={error} compact />}
        <Button type="submit" loading={busy} className="w-full"><KeyRound className="size-4" aria-hidden="true" /> Set new password</Button>
      </form>
    </Card>
  );
}
