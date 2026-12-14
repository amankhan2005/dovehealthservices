import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { useAuth } from "./AuthContext";
import Logo from "../components/Logo";
import { Button, ErrorState, Notice } from "../components/ui";

export default function Login() {
  const auth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [challenge, setChallenge] = useState(null); // set when a two-factor code is needed
  const [code, setCode] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  if (auth.status === "authed") return <Navigate to={location.state?.from || "/admin"} replace />;

  const go = () => navigate(location.state?.from || "/admin", { replace: true });

  async function submit(e) {
    e.preventDefault();
    setError(null);
    if (!form.email || !form.password) return setError({ message: "Enter your email and password." });
    setLoading(true);
    try {
      const res = await auth.login(form.email.trim(), form.password);
      if (res.twoFactor) {
        setChallenge(res.twoFactor.challenge);
        setForm((f) => ({ ...f, password: "" }));
      } else go(res.user);
    } catch (err) {
      setError(err);
      setForm((f) => ({ ...f, password: "" }));
    } finally {
      setLoading(false);
    }
  }

  async function submitCode(e) {
    e.preventDefault();
    setError(null);
    if (!code.trim()) return setError({ message: "Enter the code from your authenticator app." });
    setLoading(true);
    try {
      go(await auth.verifyTwoFactor(challenge, code.trim()));
    } catch (err) {
      setError(err);
      setCode("");
      if (err.data?.code === "CHALLENGE_EXPIRED") setChallenge(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(480px,560px)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#0b1020] p-12 text-slate-300 lg:flex">
        <div className="pointer-events-none absolute -left-24 -top-24 size-[28rem] rounded-full bg-indigo-600/30 blur-3xl anim-float" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-32 right-0 size-[26rem] rounded-full bg-fuchsia-600/20 blur-3xl anim-float" style={{ animationDelay: "-4s" }} aria-hidden="true" />
        <Logo reversed className="relative h-11 w-auto self-start" />
        <div className="relative">
          <span className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-indigo-200">
            <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden="true" /> Admin Panel
          </span>
          <p className="max-w-[20ch] text-[2.6rem] font-semibold leading-[1.08] tracking-[-0.035em] text-white">
            Listen to your people. <span className="bg-linear-to-r from-indigo-300 via-fuchsia-300 to-amber-200 bg-clip-text text-transparent">Improve continuously.</span>
          </p>
          <ul className="mt-8 space-y-3 text-[14.5px]">
            {["Employee and client feedback in one place", "Appointment enquiries from the website", "Every sensitive action is audit-logged"].map((t) => (
              <li key={t} className="flex items-center gap-3"><span className="grid size-6 place-items-center rounded-full bg-white/10 text-emerald-300">✓</span>{t}</li>
            ))}
          </ul>
        </div>
        <p className="relative text-[12.5px] text-slate-500">Authorized Dove Health staff only. Activity in this dashboard is logged.</p>
      </aside>

      <main className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="anim-fade-up w-full max-w-sm rounded-3xl border border-line/80 bg-white/90 p-7 shadow-[0_30px_60px_-35px_rgba(15,23,42,0.35)] backdrop-blur sm:p-8">
          <Logo className="mb-10 h-10 w-auto lg:hidden" />
          <span className="eyebrow">Dove Health admin</span>
          <h1 className="text-[1.8rem] font-semibold tracking-[-0.02em] text-ink">Sign in</h1>
          <p className="mt-2 text-[14.5px] text-muted">Sign in with your Dove Health admin email and password.</p>

          {auth.notice && (
            <Notice tone="info" className="mt-6">
              {auth.notice}
            </Notice>
          )}

          {challenge ? (
            <form onSubmit={submitCode} className="mt-8 space-y-5" noValidate>
              <div>
                <label htmlFor="code" className="field-label">
                  Authentication code
                </label>
                <input id="code" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={20} className="input tracking-[0.2em]" value={code} onChange={(e) => setCode(e.target.value)} />
                <p className="mt-1.5 text-[13px] text-muted">Enter the 6-digit code from your authenticator app, or one of your recovery codes.</p>
              </div>
              {error && <ErrorState error={error} compact />}
              <Button type="submit" loading={loading} className="w-full">
                <LockKeyhole className="size-4" aria-hidden="true" /> Verify and sign in
              </Button>
              <button type="button" className="text-[13px] font-semibold text-brand" onClick={() => { setChallenge(null); setCode(""); setError(null); }}>
                Back to sign-in
              </button>
            </form>
          ) : (
          <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
            <div>
              <label htmlFor="email" className="field-label">
                Email
              </label>
              <input id="email" type="email" autoComplete="username" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor="password" className="field-label">
                  Password
                </label>
                <Link to="/admin/forgot-password" className="text-[13px] font-semibold text-brand">Forgot password?</Link>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  className="input pr-12 [&::-ms-reveal]:hidden"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  aria-controls="password"
                  title={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-[10px] text-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand"
                >
                  {showPassword ? <EyeOff className="size-[18px]" aria-hidden="true" /> : <Eye className="size-[18px]" aria-hidden="true" />}
                </button>
              </div>
            </div>
            {error && <ErrorState error={error} compact />}
            <Button type="submit" loading={loading} className="w-full">
              <LockKeyhole className="size-4" aria-hidden="true" /> Sign in
            </Button>
          </form>
          )}
          <p className="mt-8 text-[13px] leading-relaxed text-muted">New Admin or Manager? Use your company email and the temporary password from your invitation email; you'll choose your own password next. Temporary password expired? Ask a Super Admin to send a new one. Lost your authenticator app? Use one of your recovery codes.</p>
        </div>
      </main>
    </div>
  );
}
