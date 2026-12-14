// Super Admin → Admin & Manager Management.
//
// Administrative accounts (role, status, invitation) and the employee directory (verified
// company accounts from the employee portal), from which a Super Admin promotes people to
// Admin or Manager. Every change is confirmed here, then the API asks for the Super Admin's
// password (step-up) and records it in the audit log. Temporary passwords are only ever sent by
// email: this page never sees them.
import { useEffect, useState } from "react";
import { Ban, KeyRound, MailWarning, RefreshCw, RotateCcw, Search, ShieldCheck, UserCog, UserPlus } from "lucide-react";
import { api, qs } from "../lib/api";
import { fmtDateTime, relative } from "../lib/format";
import { PageHeader } from "./AdminLayout";
import { ROLE_LABEL } from "./sections";
import { Badge, Button, ConfirmModal, EmptyState, ErrorState, LoadingBlock, Notice, Pagination, Panel, useAsync, useToast } from "../components/ui";

const ROLE_TONE = { super_admin: "accent", admin: "brand", manager: "neutral" };
const ROLE_HELP = {
  admin: "Admin: the whole business Admin Panel — dashboard, appointments and enquiries (including Spam, Trash and email retries), surveys, employee portal and reports. Can't manage admin accounts or view the audit log.",
  manager: "Manager: appointments and enquiries only — view them with the customer details needed to follow up, and update their status. No dashboard, Spam, Trash, deletion or other sections.",
};

function RoleBadge({ role }) {
  return <Badge tone={ROLE_TONE[role] || "neutral"}>{ROLE_LABEL[role] || role}</Badge>;
}

function StatusBadge({ a }) {
  if (a.status === "disabled") return <Badge tone="danger" dot>Disabled</Badge>;
  if (a.invitation.status === "sending") return <Badge tone="warn" dot>Sending email…</Badge>;
  if (a.status === "pending") {
    if (a.invitation.status === "failed") return <Badge tone="danger" dot>Invitation not sent</Badge>;
    if (a.tempPasswordExpired) return <Badge tone="warn" dot>Invitation expired</Badge>;
    return <Badge tone="brand" dot>Invited</Badge>;
  }
  if (a.mustChangePassword) return a.tempPasswordExpired ? <Badge tone="warn" dot>Reset expired</Badge> : <Badge tone="warn" dot>Password reset sent</Badge>;
  return <Badge tone="success" dot>Active</Badge>;
}

function statusNote(a) {
  if (a.status === "pending" && a.invitation.status === "failed") return a.invitation.error || "The invitation email couldn't be sent.";
  if (a.mustChangePassword && !a.tempPasswordExpired && a.tempPasswordExpiresAt) return `Temporary password valid until ${fmtDateTime(a.tempPasswordExpiresAt)}`;
  if (a.mustChangePassword && a.tempPasswordExpired) return "The temporary password expired unused. Send a new one.";
  if (a.lastLoginAt) return `Last sign-in ${relative(a.lastLoginAt)}`;
  return a.status === "pending" ? "Hasn't signed in yet" : "";
}

// What each action does, for the confirmation dialog.
function describe(action) {
  const { kind, account: a, employee: e, role } = action;
  switch (kind) {
    case "promote":
      return {
        title: `Make ${e.name} ${role === "admin" ? "an Admin" : "a Manager"}?`,
        confirm: `Promote to ${ROLE_LABEL[role]}`,
        body: (
          <>
            <p><b>{e.name}</b> will get a <b>{ROLE_LABEL[role]}</b> account that signs in with <b>{e.email}</b>.</p>
            <p className="mt-2 text-[13.5px] text-muted">{ROLE_HELP[role]}</p>
            <p className="mt-2 text-[13.5px]">A temporary password (valid 24 hours) is emailed to them. They must choose their own password at first sign-in.</p>
          </>
        ),
      };
    case "role":
      return {
        title: `Change ${a.name} to ${ROLE_LABEL[role]}?`,
        confirm: `Change to ${ROLE_LABEL[role]}`,
        body: (
          <>
            <p><b>{a.name}</b> ({a.email}) changes from <b>{ROLE_LABEL[a.role]}</b> to <b>{ROLE_LABEL[role]}</b>. They are signed out and get the new access when they sign in again.</p>
            <p className="mt-2 text-[13.5px] text-muted">{ROLE_HELP[role]}</p>
          </>
        ),
      };
    case "disable":
      return { title: `Disable ${a.name}'s account?`, confirm: "Disable account", danger: true, body: <p><b>{a.name}</b> ({a.email}) is signed out everywhere and can't sign in until the account is reactivated. Nothing else is deleted.</p> };
    case "enable":
      return { title: `Reactivate ${a.name}'s account?`, confirm: "Reactivate", body: <p><b>{a.name}</b> can sign in again as <b>{ROLE_LABEL[a.role]}</b> with their existing password.{a.mustChangePassword && a.tempPasswordExpired ? " Their temporary password has expired: send a new one afterwards." : ""}</p> };
    case "temp": {
      const invite = a.status === "pending";
      return {
        title: invite ? `Send ${a.name} a new invitation?` : `Reset ${a.name}'s password?`,
        confirm: invite ? "Send invitation" : "Reset password",
        danger: !invite,
        body: (
          <p>
            A new temporary password (valid 24 hours) is emailed to <b>{a.email}</b>
            {invite ? "; any earlier one stops working." : ". Their current password stops working, they are signed out, and they must choose a new password at next sign-in."}
          </p>
        ),
      };
    }
    default:
      return { title: "", confirm: "", body: null };
  }
}

function AccountActions({ a, onAction }) {
  if (a.locked) return <span className="text-[12.5px] text-muted">{a.isSelf ? "You" : "Protected"}</span>;
  const disabled = a.status === "disabled";
  return (
    <span className="flex flex-wrap justify-end gap-1.5">
      {!disabled && (
        <Button size="sm" variant="secondary" onClick={() => onAction({ kind: "role", account: a, role: a.role === "admin" ? "manager" : "admin" })}>
          <UserCog className="size-3.5" /> {a.role === "admin" ? "Change to Manager" : "Change to Admin"}
        </Button>
      )}
      {!disabled && (
        <Button size="sm" variant="secondary" onClick={() => onAction({ kind: "temp", account: a })}>
          {a.status === "pending" ? <><RefreshCw className="size-3.5" /> {a.invitation.status === "failed" ? "Retry invitation" : "Resend invitation"}</> : <><KeyRound className="size-3.5" /> Reset password</>}
        </Button>
      )}
      {disabled ? (
        <Button size="sm" onClick={() => onAction({ kind: "enable", account: a })}><RotateCcw className="size-3.5" /> Reactivate</Button>
      ) : (
        <Button size="sm" variant="danger" onClick={() => onAction({ kind: "disable", account: a })}><Ban className="size-3.5" /> Disable</Button>
      )}
    </span>
  );
}

function AccountsPanel({ data, loading, error, reload, onAction }) {
  return (
    <Panel title="Administrative accounts" subtitle="Who can sign in to the Admin Panel, and with which role." bodyClassName="" actions={<ShieldCheck className="size-4 text-muted" aria-hidden="true" />}>
      {error ? <div className="p-4"><ErrorState error={error} onRetry={reload} /></div> : loading && !data ? <LoadingBlock rows={4} /> : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="table text-[13.5px]">
              <thead><tr><th>Person</th><th>Role</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
              <tbody>
                {data.items.map((a) => (
                  <tr key={a.id}>
                    <td><span className="block font-semibold text-ink">{a.name}{a.isSelf && <span className="ml-1.5 text-[12px] font-normal text-muted">(you)</span>}</span><span className="block text-muted">{a.email}</span></td>
                    <td><RoleBadge role={a.role} /></td>
                    <td><StatusBadge a={a} /><span className={`mt-1 block max-w-xs text-[12px] ${a.invitation.status === "failed" ? "text-crisis" : "text-muted"}`}>{statusNote(a)}</span></td>
                    <td className="text-right"><AccountActions a={a} onAction={onAction} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="divide-y divide-line md:hidden">
            {data.items.map((a) => (
              <li key={a.id} className="space-y-2 px-4 py-4">
                <span className="flex flex-wrap items-center gap-2"><span className="font-semibold text-ink">{a.name}</span><RoleBadge role={a.role} /><StatusBadge a={a} /></span>
                <span className="block text-[13px] text-muted">{a.email}</span>
                <span className={`block text-[12px] ${a.invitation.status === "failed" ? "text-crisis" : "text-muted"}`}>{statusNote(a)}</span>
                <AccountActions a={a} onAction={onAction} />
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}

function EmployeesPanel({ refreshKey, onAction }) {
  const [draft, setDraft] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useAsync(() => api.get(`/admin/accounts/employees${qs({ q, page })}`), [q, page, refreshKey]);
  useEffect(() => {
    const t = setTimeout(() => {
      setQ(draft.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [draft]);

  const actions = (e) => {
    if (e.account) return <span className="text-[12.5px] text-muted">Has an account (above)</span>;
    if (!e.portalActive) return <span className="text-[12.5px] text-muted">Portal access switched off</span>;
    return (
      <span className="flex flex-wrap justify-end gap-1.5">
        <Button size="sm" variant="secondary" onClick={() => onAction({ kind: "promote", employee: e, role: "manager" })}><UserPlus className="size-3.5" /> Promote to Manager</Button>
        <Button size="sm" onClick={() => onAction({ kind: "promote", employee: e, role: "admin" })}><UserPlus className="size-3.5" /> Promote to Admin</Button>
      </span>
    );
  };

  return (
    <Panel title="Employees" subtitle="Staff who have signed in to the employee portal with their company Google account. Only they can be given admin access." bodyClassName="">
      <div className="border-b border-line p-4">
        <label className="relative block">
          <span className="sr-only">Search employees</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input className="input pl-10" placeholder="Search by name or company email" value={draft} onChange={(ev) => setDraft(ev.target.value)} />
        </label>
      </div>
      {error ? <div className="p-4"><ErrorState error={error} onRetry={reload} /></div> : loading && !data ? <LoadingBlock rows={6} /> : !data.items.length ? (
        <EmptyState title={q ? "No matching employees" : "No employees yet"}>{q ? "Try a different name or email." : "Employees appear here after they first sign in to the employee portal."}</EmptyState>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="table text-[13.5px]">
              <thead><tr><th>Employee</th><th>Current role</th><th className="text-right">Actions</th></tr></thead>
              <tbody>
                {data.items.map((e) => (
                  <tr key={e.id}>
                    <td><span className="block font-semibold text-ink">{e.name}</span><span className="block text-muted">{e.email}{e.designation ? ` · ${e.designation}` : ""}</span></td>
                    <td>{e.account ? <span className="flex flex-wrap items-center gap-1.5"><RoleBadge role={e.account.role} /><StatusBadge a={e.account} /></span> : <span className="text-muted">Employee</span>}</td>
                    <td className="text-right">{actions(e)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="divide-y divide-line md:hidden">
            {data.items.map((e) => (
              <li key={e.id} className="space-y-2 px-4 py-4">
                <span className="block font-semibold text-ink">{e.name}</span>
                <span className="block text-[13px] text-muted">{e.email}</span>
                {e.account && <span className="flex flex-wrap items-center gap-1.5"><RoleBadge role={e.account.role} /><StatusBadge a={e.account} /></span>}
                {actions(e)}
              </li>
            ))}
          </ul>
          <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} label="employees" />
        </>
      )}
    </Panel>
  );
}

export default function AdminAccounts() {
  const toast = useToast();
  const accounts = useAsync(() => api.get("/admin/accounts"), []);
  const [action, setAction] = useState(null);
  const [busy, setBusy] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [failure, setFailure] = useState(null);

  async function run() {
    const { kind, account: a, employee: e, role } = action;
    setBusy(true);
    try {
      let res;
      if (kind === "promote") res = await api.post("/admin/accounts", { employeeId: e.id, role });
      if (kind === "role") res = await api.patch(`/admin/accounts/${a.id}/role`, { role });
      if (kind === "disable") res = await api.post(`/admin/accounts/${a.id}/disable`);
      if (kind === "enable") res = await api.post(`/admin/accounts/${a.id}/enable`);
      if (kind === "temp") res = await api.post(`/admin/accounts/${a.id}/temporary-password`);
      const who = res.account?.name || e?.name || a?.name;
      if (res.invitation && !res.invitation.sent) {
        setFailure({ name: who, error: res.invitation.error });
        toast("The email couldn't be sent. The account can't be used until it is.", "error");
      } else {
        setFailure(null);
        toast(
          kind === "promote" ? `${who} is now ${role === "admin" ? "an Admin" : "a Manager"}. Their invitation email was sent.`
            : kind === "role" ? `${who} is now ${ROLE_LABEL[role]}.`
              : kind === "disable" ? `${who}'s account is disabled.`
                : kind === "enable" ? `${who}'s account is active again.`
                  : `A new temporary password was emailed to ${who}.`
        );
      }
      setAction(null);
    } catch (err) {
      // Cancelled password confirmation: just close; anything else: show it.
      if (!(err.status === 403 && err.data?.code === "REAUTH_REQUIRED")) toast(err.message, "error");
      setAction(null);
    } finally {
      setBusy(false);
      accounts.reload();
      setRefreshKey((k) => k + 1);
    }
  }

  const info = action ? describe(action) : null;
  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="Admin & Manager Management"
        description="Give employees Admin or Manager access, change roles, disable accounts and send new temporary passwords. Each change asks for your password and is recorded in the audit log."
      />
      <div className="space-y-6">
        {accounts.data?.emailDelivery && !accounts.data.emailDelivery.ready && (
          <Notice tone="warn" icon={MailWarning}>
            <b>Admin Panel emails can't be delivered from this server yet.</b> Invitations, temporary passwords and password-reset links won't arrive until this is fixed (no account is activated without its email, and existing passwords keep working):
            <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
              {accounts.data.emailDelivery.problems.map((p) => <li key={p}>{p}</li>)}
            </ul>
          </Notice>
        )}
        {failure && (
          <Notice tone="warn" icon={MailWarning}>
            <b>{failure.name}'s email wasn't sent:</b> {failure.error} The account stays unusable until an email goes out: use <b>Retry invitation</b> below once email delivery works.
          </Notice>
        )}
        <AccountsPanel {...accounts} onAction={setAction} />
        <EmployeesPanel refreshKey={refreshKey} onAction={setAction} />
      </div>
      {info && (
        <ConfirmModal open onClose={() => !busy && setAction(null)} onConfirm={run} loading={busy} title={info.title} confirmLabel={info.confirm} danger={info.danger}>
          {info.body}
        </ConfirmModal>
      )}
    </>
  );
}
