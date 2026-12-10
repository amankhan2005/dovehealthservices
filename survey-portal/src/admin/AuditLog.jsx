import { useState } from "react";
import { api, qs } from "../lib/api";
import { fmtDateTime } from "../lib/format";
import { PageHeader } from "./AdminLayout";
import { EmptyState, ErrorState, LoadingBlock, Pagination, Panel, useAsync } from "../components/ui";

function details(d) {
  if (!d || !Object.keys(d).length) return "";
  return Object.entries(d)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : v}`)
    .join(" · ");
}

export default function AuditLog() {
  const [action, setAction] = useState("");
  const [actor, setActor] = useState("");
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useAsync(() => api.get(`/admin/audit${qs({ action, actor, page })}`), [action, actor, page]);

  return (
    <>
      <PageHeader eyebrow="Administration" title="Audit log" description="Sign-ins, contact-detail access, exports and every change to questions, recipients, campaigns and users." />
      <Panel bodyClassName="">
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-2">
          <select className="input" aria-label="Action" value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }}>
            <option value="">All actions</option>
            {data?.actions.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <input className="input" placeholder="Filter by user email" aria-label="User" value={actor} onChange={(e) => { setActor(e.target.value); setPage(1); }} />
        </div>
        {error ? <div className="p-4"><ErrorState error={error} onRetry={reload} /></div> : loading && !data ? <LoadingBlock rows={8} /> : !data.items.length ? <EmptyState title="No matching entries" /> : (
          <div className="overflow-x-auto">
            <table className="table text-[13.5px]">
              <thead><tr><th>When</th><th>User</th><th>Action</th><th>Target</th><th>Details</th><th>IP</th></tr></thead>
              <tbody>
                {data.items.map((i) => (
                  <tr key={i.id}>
                    <td className="whitespace-nowrap">{fmtDateTime(i.at)}</td>
                    <td>{i.actorEmail || <span className="text-muted">system</span>}</td>
                    <td><code className="rounded bg-paper px-1.5 py-0.5 text-[12.5px] text-ink">{i.action}</code></td>
                    <td className="whitespace-nowrap text-muted">{i.targetType}{i.targetId ? ` · ${i.targetId.slice(-8)}` : ""}</td>
                    <td className="max-w-md break-words text-[12.5px] text-muted">{details(i.details)}</td>
                    <td className="whitespace-nowrap text-muted">{i.ip}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} label="entries" />}
      </Panel>
    </>
  );
}
