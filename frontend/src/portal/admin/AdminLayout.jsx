import { useEffect, useState } from "react";
import { Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  BarChart3,
  BriefcaseBusiness,
  ClipboardList,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  ScrollText,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "./AuthContext";
import Logo from "../components/Logo";
import { Spinner } from "../components/ui";
import { api } from "../lib/api";

const NAV = [
  { group: "Insights", items: [
    { to: "/admin", end: true, label: "Overview", icon: LayoutDashboard, perm: "analytics:read" },
    { to: "/admin/responses/employee", label: "Employee feedback", icon: BriefcaseBusiness, perm: "responses:read" },
    { to: "/admin/responses/client", label: "Client feedback", icon: HeartHandshake, perm: "responses:read" },
    { to: "/admin/analytics", label: "Analytics & reports", icon: BarChart3, perm: "analytics:read" },
  ] },
  { group: "Manage", items: [
    { to: "/admin/surveys", label: "Surveys", icon: SlidersHorizontal, perm: "analytics:read" },
    { to: "/admin/questions", label: "Questions", icon: ClipboardList, perm: "responses:read" },
    { to: "/admin/recipients", label: "Recipients", icon: Users, perm: "recipients:read" },
    { to: "/admin/campaigns", label: "Email campaigns", icon: Mail, perm: "campaigns:read" },
  ] },
  { group: "Administration", items: [
    { to: "/admin/audit", label: "Audit log", icon: ScrollText, perm: "audit:read" },
  ] },
];

const ROLE_LABEL = { super_admin: "Super admin" };

function Sidebar({ onNavigate }) {
  const { user, can, logout } = useAuth();
  return (
    <div className="flex h-full flex-col bg-night text-white/70">
      <div className="flex h-18 items-center px-5">
        <Logo reversed className="h-8 w-auto" />
      </div>
      <nav className="flex-1 overflow-y-auto px-3 pb-6" aria-label="Dashboard">
        {NAV.map((g) => {
          const items = g.items.filter((i) => can(i.perm));
          if (!items.length) return null;
          return (
            <div key={g.group} className="mt-5">
              <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/40">{g.group}</p>
              <ul className="space-y-0.5">
                {items.map(({ to, end, label, icon: Icon }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      end={end}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        `flex min-h-10 items-center gap-3 rounded-md px-3 text-[14px] font-medium transition-colors ${
                          isActive ? "bg-white/10 text-white" : "hover:bg-white/5 hover:text-white"
                        }`
                      }
                    >
                      <Icon className="size-4.5 shrink-0" aria-hidden="true" />
                      {label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </nav>
      <div className="border-t border-white/10 p-3">
        <NavLink
          to="/admin/account"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-md px-3 py-2.5 hover:bg-white/5"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10 text-[13px] font-semibold text-white">
            {user?.name?.[0]?.toUpperCase()}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[13.5px] font-semibold text-white">{user?.name}</span>
            <span className="flex items-center gap-1 text-[12px]">
              {ROLE_LABEL[user?.role]}
            </span>
          </span>
        </NavLink>
        <button type="button" onClick={logout} className="mt-1 flex min-h-10 w-full items-center gap-3 rounded-md px-3 text-[14px] font-medium hover:bg-white/5 hover:text-white">
          <LogOut className="size-4.5" aria-hidden="true" /> Sign out
        </button>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  const auth = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [system, setSystem] = useState(null);

  const setupPending = auth.user?.mustChangePassword || auth.policy?.twoFactorSetupRequired;
  useEffect(() => {
    if (auth.status === "authed" && !setupPending) api.get("/admin/system").then(setSystem).catch(() => {});
  }, [auth.status, setupPending]);

  useEffect(() => {
    document.title = "Feedback dashboard · Dove Health";
  }, []);

  if (auth.status === "loading") {
    return (
      <div className="grid min-h-dvh place-items-center text-muted">
        <Spinner className="size-6" />
      </div>
    );
  }
  if (auth.status !== "authed") return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  // A temporary password, or a required two-factor set-up, must be completed first.
  if (setupPending && location.pathname !== "/admin/account") return <Navigate to="/admin/account" replace />;

  return (
    <div className="min-h-dvh bg-[#f7f6f2] lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <Sidebar />
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" className="absolute inset-0 bg-night/50" aria-label="Close menu" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-72 max-w-[85vw]">
            <Sidebar onNavigate={() => setOpen(false)} />
            <button type="button" onClick={() => setOpen(false)} className="absolute right-2 top-4 rounded p-2 text-white/80" aria-label="Close menu">
              <X className="size-5" />
            </button>
          </aside>
        </div>
      )}

      <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-white px-4 lg:hidden">
        <button type="button" onClick={() => setOpen(true)} className="btn btn-ghost btn-sm px-2" aria-label="Open menu">
          <Menu className="size-5" />
        </button>
        <Logo className="h-7 w-auto" />
      </header>

      {system && system.emailTransport !== "resend" && (
        <div className="border-b border-[#f0dcae] bg-warn-50 px-5 py-2 text-[13px] text-[#5c4100] lg:px-8">
          <strong>Email delivery is in “{system.emailTransport}” mode.</strong> Invitations are recorded and tracked, but no emails leave the server until the email provider is configured.
        </div>
      )}

      {system?.scheduler?.stale && auth.can("campaigns:read") && (
        <div role="status" className="border-b border-[#efc9c4] bg-crisis-50 px-5 py-2 text-[13px] text-crisis lg:px-8">
          <strong>The invitation scheduler hasn't run in the last 30 minutes</strong>
          {system.scheduler.lastSuccessAt ? ` (last run ${new Date(system.scheduler.lastSuccessAt).toLocaleString()})` : " (no runs recorded yet)"}.
          Recurring invitations and email retries are paused until it runs again. Check the server or the survey:tick cron job.
        </div>
      )}

      <main className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <Outlet context={{ system }} />
      </main>
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <span className="eyebrow mb-1.5">{eyebrow}</span>}
        <h1 className="text-[1.65rem] font-semibold tracking-[-0.02em] text-ink sm:text-[1.9rem]">{title}</h1>
        {description && <p className="mt-1.5 max-w-[70ch] text-[14.5px] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
