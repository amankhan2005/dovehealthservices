import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { LockKeyhole } from "lucide-react";
import { useAuth } from "./AuthContext";
import Logo from "../components/Logo";
import { Button, ErrorState, Notice } from "../components/ui";

export default function Login() {
  const auth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  if (auth.status === "authed") return <Navigate to={location.state?.from || "/admin"} replace />;

  async function submit(e) {
    e.preventDefault();
    setError(null);
    if (!form.email || !form.password) return setError({ message: "Enter your email and password." });
    setLoading(true);
    try {
      const user = await auth.login(form.email.trim(), form.password);
      navigate(user.mustChangePassword ? "/admin/account" : location.state?.from || "/admin", { replace: true });
    } catch (err) {
      setError(err);
      setForm((f) => ({ ...f, password: "" }));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(480px,560px)]">
      <aside className="relative hidden flex-col justify-between bg-night p-12 text-white/75 lg:flex">
        <Logo reversed className="h-11 w-auto self-start" />
        <div>
          <span className="eyebrow text-[#9fbad6]">HR / Admin</span>
          <p className="max-w-[22ch] text-[2.4rem] font-semibold leading-[1.1] tracking-[-0.03em] text-white">Listen to your people. Improve continuously.</p>
          <p className="mt-5 max-w-[46ch] text-[15px] leading-relaxed">
            Review employee and client feedback, track satisfaction every 15 days, and manage survey invitations — in one restricted-access dashboard.
          </p>
        </div>
        <p className="text-[12.5px] text-white/55">Authorized Dove Health staff only. Activity in this dashboard is logged.</p>
      </aside>

      <main className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-sm">
          <Logo className="mb-10 h-10 w-auto lg:hidden" />
          <span className="eyebrow">Feedback dashboard</span>
          <h1 className="text-[1.8rem] font-semibold tracking-[-0.02em] text-ink">Sign in</h1>
          <p className="mt-2 text-[14.5px] text-muted">Use the work email your administrator registered for you.</p>

          {auth.notice && (
            <Notice tone="info" className="mt-6">
              {auth.notice}
            </Notice>
          )}

          <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
            <div>
              <label htmlFor="email" className="field-label">
                Email
              </label>
              <input id="email" type="email" autoComplete="username" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label htmlFor="password" className="field-label">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                className="input"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            {error && <ErrorState error={error} compact />}
            <Button type="submit" loading={loading} className="w-full">
              <LockKeyhole className="size-4" aria-hidden="true" /> Sign in
            </Button>
          </form>
          <p className="mt-8 text-[13px] leading-relaxed text-muted">Forgot your password? Ask a super admin to reset it — resets are logged and give you a one-time temporary password.</p>
        </div>
      </main>
    </div>
  );
}
