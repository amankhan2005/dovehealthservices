import { useEffect, useState } from "react";
import { Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import { AlertTriangle, ChevronRight, LogOut, Mail, Menu, ShieldCheck, X } from "lucide-react";
import { useAuth } from "./AuthContext";
import Logo from "../components/Logo";
import { Spinner } from "../components/ui";
import { api } from "../lib/api";
import { NAV, ROLE_LABEL, sectionFor } from "./sections";
import { ChangePasswordPanel, SecurityDialog, TwoFactorPanel } from "./Security";

const CONSOLE_LABEL = { super_admin: "Super Admin console", admin: "Admin console", manager: "Manager workspace" };

function Avatar({ name, className = "size-9 text-[13.5px]" }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-full bg-linear-to-br from-indigo-400 to-fuchsia-500 font-semibold text-white ring-2 ring-white/15 ${className}`} aria-hidden="true">
      {(name || "?").trim()[0]?.toUpperCase()}
    </span>
  );
}

function Sidebar({ onNavigate, onSecurity }) {
  const { user, can, logout, signingOut, signOutError } = useAuth();
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-[#0b1020] text-slate-300">
      {/* Soft colour wash behind the navigation. */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(420px_260px_at_0%_0%,rgba(99,102,241,0.28),transparent_70%),radial-gradient(360px_300px_at_100%_100%,rgba(236,72,153,0.14),transparent_70%)]" aria-hidden="true" />
      <div className="relative flex h-18 items-center gap-3 px-5">
        <Logo reversed className="h-8 w-auto" />
      </div>
      <p className="relative mx-5 mb-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-white/8 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-indigo-200">
        <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden="true" /> {CONSOLE_LABEL[user?.role] || "Admin console"}
      </p>
      <nav className="relative flex-1 overflow-y-auto px-3 pb-6" aria-label="Dashboard">
        {NAV.map((g) => {
          // Nothing to navigate to until a temporary password has been replaced.
          const items = user?.mustChangePassword ? [] : g.items.filter((i) => can(i.perm));
          if (!items.length) return null;
          return (
            <div key={g.group} className="mt-5">
              <p className="px-3 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-slate-500">{g.group}</p>
              <ul className="space-y-1">
                {items.map(({ to, end, label, icon: Icon, tile, bar }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      end={end}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        `group relative flex min-h-11 items-center gap-3 rounded-xl px-2.5 text-[14px] font-medium transition-all duration-200 ${
                          isActive ? "bg-white/[0.09] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]" : "text-slate-400 hover:bg-white/[0.05] hover:text-white"
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span className={`absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full transition-opacity ${bar} ${isActive ? "opacity-100" : "opacity-0"}`} aria-hidden="true" />
                          <span className={`tile size-8 transition-all duration-200 ${isActive ? `${tile} shadow-lg shadow-black/30` : "bg-white/[0.06] text-slate-300 group-hover:bg-white/10 group-hover:text-white"}`}>
                            <Icon className="size-4.5" aria-hidden="true" />
                          </span>
                          <span className="truncate">{label}</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </nav>
      <div className="relative border-t border-white/10 p-3">
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            onSecurity();
          }}
          className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-white/[0.06]"
        >
          <Avatar name={user?.name} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13.5px] font-semibold text-white">{user?.name}</span>
            <span className="block truncate text-[12px] text-slate-400">{ROLE_LABEL[user?.role]} · Account & password</span>
          </span>
          <ShieldCheck className={`size-4.5 ${user?.twoFactorEnabled ? "text-emerald-400" : "text-slate-500"}`} aria-label={user?.twoFactorEnabled ? "Two-factor sign-in on" : "Two-factor sign-in off"} />
        </button>
        <button type="button" onClick={() => logout()} disabled={signingOut} aria-busy={signingOut} className="mt-1 flex min-h-10 w-full items-center gap-3 rounded-xl px-2.5 text-[14px] font-medium text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-70">
          <span className="tile size-8 bg-white/[0.06]">{signingOut ? <Spinner className="size-4" /> : <LogOut className="size-4" aria-hidden="true" />}</span> {signingOut ? "Signing out…" : "Sign out"}
        </button>
        {signOutError && (
          <p role="alert" className="mt-2 rounded-lg bg-rose-500/15 px-3 py-2 text-[12.5px] leading-snug text-rose-200">
            {signOutError}
          </p>
        )}
      </div>
    </div>
  );
}

function TopBar({ onMenu, onSecurity, system }) {
  const { user } = useAuth();
  const location = useLocation();
  const section = sectionFor(location.pathname);
  const SectionIcon = section.icon;
  return (
    <header className="sticky top-0 z-20 border-b border-line/70 bg-white/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button type="button" onClick={onMenu} className="btn btn-ghost btn-sm px-2 lg:hidden" aria-label="Open menu">
          <Menu className="size-5" />
        </button>
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-[13.5px]">
          <span className={`tile size-7 ${section.tile}`}><SectionIcon className="size-4" aria-hidden="true" /></span>
          <span className="hidden text-muted sm:inline">{section.group}</span>
          <ChevronRight className="hidden size-3.5 text-line-strong sm:inline" aria-hidden="true" />
          <span className="truncate font-semibold text-ink">{section.label}</span>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {system && (
            <span
              className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold ring-1 ring-inset sm:inline-flex ${
                system.emailTransport === "resend" ? "bg-emerald-50 text-emerald-700 ring-emerald-600/15" : "bg-amber-50 text-amber-800 ring-amber-600/20"
              }`}
              title={system.emailTransport === "resend" ? "Survey emails are delivered" : "Survey emails are recorded but not sent"}
            >
              <Mail className="size-3.5" aria-hidden="true" /> Email {system.emailTransport === "resend" ? "on" : "off"}
            </span>
          )}
          <button type="button" onClick={onSecurity} className="rounded-full transition-transform hover:scale-105" aria-label="Account and security">
            <Avatar name={user?.name} className="size-9 text-[13.5px] ring-indigo-100" />
          </button>
        </div>
      </div>
    </header>
  );
}

// First sign-in with a temporary password (new account or reset): nothing else is available
// until the person sets their own password (the API refuses every other request as well).
function PasswordChangeGate() {
  const { user, logout, signingOut, signOutError } = useAuth();
  return (
    <div className="admin-enter mx-auto max-w-xl">
      <PageHeader eyebrow="Welcome" title={`Set your password, ${(user?.name || "").split(" ")[0] || "there"}`} description={`You're signed in as ${user?.email} (${ROLE_LABEL[user?.role] || "admin"}). Choose a password only you know to continue to the Admin Panel.`} />
      <ChangePasswordPanel firstLogin />
      <button type="button" onClick={() => logout()} disabled={signingOut} className="mt-4 text-[13.5px] font-semibold text-brand disabled:opacity-60">{signingOut ? "Signing out…" : "Sign out"}</button>
      {signOutError && <p role="alert" className="mt-2 text-[13px] text-crisis">{signOutError}</p>}
    </div>
  );
}

function TwoFactorGate() {
  const { logout, signingOut, signOutError } = useAuth();
  return (
    <div className="admin-enter mx-auto max-w-2xl">
      <PageHeader eyebrow="Security" title="Set up two-factor sign-in" description="Two-factor sign-in is required for every admin account on this server. Set it up to continue to the dashboard." />
      <TwoFactorPanel />
      <button type="button" onClick={() => logout()} disabled={signingOut} className="mt-4 text-[13.5px] font-semibold text-brand disabled:opacity-60">{signingOut ? "Signing out…" : "Sign out"}</button>
      {signOutError && <p role="alert" className="mt-2 text-[13px] text-crisis">{signOutError}</p>}
    </div>
  );
}

export default function AdminLayout() {
  const auth = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [security, setSecurity] = useState(false);
  const [system, setSystem] = useState(null);

  const passwordPending = !!auth.user?.mustChangePassword;
  const setupPending = auth.policy?.twoFactorSetupRequired;
  const canSystem = auth.can("system:read");
  useEffect(() => {
    if (auth.status === "authed" && !setupPending && !passwordPending && canSystem) api.get("/admin/system").then(setSystem).catch(() => {});
  }, [auth.status, setupPending, passwordPending, canSystem]);

  useEffect(() => {
    document.title = `${sectionFor(location.pathname).label} · Dove Health admin`;
    setOpen(false);
  }, [location.pathname]);

  if (auth.status === "loading") {
    return (
      <div className="grid min-h-dvh place-items-center text-muted">
        <Spinner className="size-6" />
      </div>
    );
  }
  if (auth.status !== "authed") return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;

  return (
    <div className="min-h-dvh lg:pl-[17rem]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[17rem] lg:block">
        <Sidebar onSecurity={() => setSecurity(true)} />
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" className="anim-fade-in absolute inset-0 bg-[#0b1020]/60 backdrop-blur-[2px]" aria-label="Close menu" onClick={() => setOpen(false)} />
          <aside className="drawer-left relative h-full w-72 max-w-[85vw]">
            <Sidebar onNavigate={() => setOpen(false)} onSecurity={() => setSecurity(true)} />
            <button type="button" onClick={() => setOpen(false)} className="absolute right-2 top-4 rounded-lg p-2 text-white/80 hover:bg-white/10" aria-label="Close menu">
              <X className="size-5" />
            </button>
          </aside>
        </div>
      )}

      <TopBar onMenu={() => setOpen(true)} onSecurity={() => setSecurity(true)} system={system} />

      {(system?.emailTransport && system.emailTransport !== "resend") || (system?.scheduler?.stale && auth.can("campaigns:read")) ? (
        <div className="mx-auto max-w-[1320px] space-y-2 px-4 pt-5 sm:px-6 lg:px-8">
          {system.emailTransport !== "resend" && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-2.5 text-[13px] text-amber-900">
              <Mail className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p><strong>Email delivery is in “{system.emailTransport}” mode.</strong> Invitations are recorded and tracked, but no emails leave the server until the email provider is configured.</p>
            </div>
          )}
          {system?.scheduler?.stale && auth.can("campaigns:read") && (
            <div role="status" className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/80 px-4 py-2.5 text-[13px] text-rose-800">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>
                <strong>The invitation scheduler hasn't run in the last 30 minutes</strong>
                {system.scheduler.lastSuccessAt ? ` (last run ${new Date(system.scheduler.lastSuccessAt).toLocaleString()})` : " (no runs recorded yet)"}.
                Recurring invitations and email retries are paused until it runs again. Check the server or the survey:tick cron job.
              </p>
            </div>
          )}
        </div>
      ) : null}

      <main key={location.pathname} className="admin-enter mx-auto max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {passwordPending ? <PasswordChangeGate /> : setupPending ? <TwoFactorGate /> : <Outlet context={{ system }} />}
      </main>

      <SecurityDialog open={security} onClose={() => setSecurity(false)} />
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, actions }) {
  const location = useLocation();
  const section = sectionFor(location.pathname);
  const Icon = section.icon;
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 items-start gap-4">
        <span className={`tile hidden size-12 shadow-lg shadow-indigo-900/10 sm:grid ${section.tile}`}>
          <Icon className="size-6" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          {eyebrow && <span className="eyebrow mb-1">{eyebrow}</span>}
          <h1 className="text-[1.6rem] font-semibold tracking-[-0.025em] text-ink sm:text-[1.85rem]">{title}</h1>
          {description && <p className="mt-1.5 max-w-[72ch] text-[14.5px] leading-relaxed text-muted">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
