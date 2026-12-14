// Dashboard sections: one place for navigation, page-header accents and overview links.
import {
  BarChart3,
  BriefcaseBusiness,
  CalendarCheck2,
  ClipboardList,
  HeartHandshake,
  IdCard,
  LayoutDashboard,
  Mail,
  ScrollText,
  SlidersHorizontal,
  UserCog,
  Users,
} from "lucide-react";

// `tile` = the section's accent gradient (icon tiles, header badge, active nav state).
export const NAV = [
  {
    group: "Insights",
    items: [
      { to: "/admin", end: true, label: "Overview", icon: LayoutDashboard, perm: "analytics:read", tile: "bg-linear-to-br from-indigo-500 to-violet-600", bar: "bg-indigo-400" },
      { to: "/admin/responses/employee", label: "Employee feedback", icon: BriefcaseBusiness, perm: "responses:read", tile: "bg-linear-to-br from-sky-500 to-blue-600", bar: "bg-sky-400" },
      { to: "/admin/responses/client", label: "Client feedback", icon: HeartHandshake, perm: "responses:read", tile: "bg-linear-to-br from-orange-400 to-rose-500", bar: "bg-orange-400" },
      { to: "/admin/analytics", label: "Analytics & reports", icon: BarChart3, perm: "analytics:read", tile: "bg-linear-to-br from-violet-500 to-fuchsia-500", bar: "bg-violet-400" },
    ],
  },
  {
    group: "Client care",
    items: [
      { to: "/admin/appointments", label: "Appointment Enquiries", icon: CalendarCheck2, perm: "appointments:read", tile: "bg-linear-to-br from-emerald-500 to-teal-500", bar: "bg-emerald-400" },
    ],
  },
  {
    group: "Manage",
    items: [
      { to: "/admin/surveys", label: "Surveys", icon: SlidersHorizontal, perm: "analytics:read", tile: "bg-linear-to-br from-pink-500 to-rose-500", bar: "bg-pink-400" },
      { to: "/admin/employee-portal", label: "Employee portal", icon: IdCard, perm: "employee_portal:read", tile: "bg-linear-to-br from-sky-600 to-indigo-600", bar: "bg-sky-500" },
      { to: "/admin/questions", label: "Questions", icon: ClipboardList, perm: "responses:read", tile: "bg-linear-to-br from-amber-400 to-orange-500", bar: "bg-amber-400" },
      { to: "/admin/recipients", label: "Recipients", icon: Users, perm: "recipients:read", tile: "bg-linear-to-br from-teal-500 to-cyan-500", bar: "bg-teal-400" },
      { to: "/admin/campaigns", label: "Email campaigns", icon: Mail, perm: "campaigns:read", tile: "bg-linear-to-br from-blue-500 to-indigo-500", bar: "bg-blue-400" },
    ],
  },
  {
    group: "Administration",
    items: [
      { to: "/admin/accounts", label: "Admin & Managers", icon: UserCog, perm: "admin_users:manage", tile: "bg-linear-to-br from-fuchsia-500 to-purple-600", bar: "bg-fuchsia-400" },
      { to: "/admin/audit", label: "Audit log", icon: ScrollText, perm: "audit:read", tile: "bg-linear-to-br from-slate-500 to-slate-700", bar: "bg-slate-400" },
    ],
  },
];

const ALL = NAV.flatMap((g) => g.items.map((i) => ({ ...i, group: g.group })));

// Where a signed-in person lands: the first section their role may open (Super Admins and
// Admins: Overview; Managers: Appointment Enquiries).
export function homePath(can) {
  return ALL.find((i) => can(i.perm))?.to || "/admin/appointments";
}

export const ROLE_LABEL = { super_admin: "Super Admin", admin: "Admin", manager: "Manager" };

// The section a dashboard path belongs to (longest matching prefix; /admin only exact).
export function sectionFor(pathname) {
  const path = pathname.replace(/\/+$/, "") || "/admin";
  if (path === "/admin") return ALL[0];
  return ALL.filter((i) => i.to !== "/admin" && (path === i.to || path.startsWith(`${i.to}/`))).sort((a, b) => b.to.length - a.to.length)[0] || ALL[0];
}
