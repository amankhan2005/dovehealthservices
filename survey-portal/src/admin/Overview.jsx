import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { ArrowDownRight, ArrowRight, ArrowUpRight, ExternalLink, MessageSquareText, Minus } from "lucide-react";
import { api } from "../lib/api";
import { fmtNum, fmtPct, fmtRating, relative, signed } from "../lib/format";
import { EmptyState, ErrorState, LoadingBlock, Panel, Skeleton, SurveyBadge, useAsync } from "../components/ui";
import { LineChart, SERIES, useBucketed } from "../charts/Charts";
import { PageHeader } from "./AdminLayout";

const KEYS = ["employee", "client"];

function Delta({ value, digits = 0, suffix = "", invert }) {
  if (value === null || value === undefined) return <span className="text-muted">No prior data</span>;
  const good = invert ? value < 0 : value > 0;
  const Icon = value === 0 ? Minus : value > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-0.5 font-semibold ${value === 0 ? "text-muted" : good ? "text-success" : "text-crisis"}`}>
      <Icon className="size-3.5" aria-hidden="true" />
      {signed(value, digits)}
      {suffix}
    </span>
  );
}

function StatTile({ label, value, sub, type }) {
  return (
    <div className="panel p-5">
      <p className="flex items-center gap-2 text-[13px] font-medium text-muted">
        {type && <span className="size-2 rounded-full" style={{ background: SERIES[type].color }} aria-hidden="true" />}
        {label}
      </p>
      <p className="mt-2 text-[2rem] font-semibold leading-none tracking-[-0.02em] tabular-nums text-ink">{value}</p>
      <p className="mt-2.5 text-[12.5px] text-muted">{sub}</p>
    </div>
  );
}

export function RatingPill({ value }) {
  if (value === null || value === undefined) return <span className="text-muted">—</span>;
  const tone = value >= 4 ? "bg-[#e7eef7] text-[#174a7c]" : value >= 3 ? "bg-paper-2 text-ink-2" : "bg-accent-50 text-accent-ink";
  return <span className={`badge tabular-nums ${tone}`}>{Number(value).toFixed(1)} / 5</span>;
}

export default function Overview() {
  const [days, setDays] = useState(90);
  const { system } = useOutletContext() || {};
  const { data, loading, error, reload } = useAsync(() => api.get(`/admin/overview?days=${days}`), [days]);
  const trend = useBucketed(data?.trend, KEYS);

  if (error) return <ErrorState error={error} onRetry={reload} />;

  const e = data?.byType?.employee;
  const c = data?.byType?.client;
  const noData = data && data.totals.all === 0;
  const publicUrl = system?.publicUrl;

  return (
    <>
      <PageHeader eyebrow="Dashboard" title="Overview" description="Feedback across both surveys. Satisfaction is the average of all 1–5 rating answers." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading && !data
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="panel space-y-3 p-5">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-3 w-32" />
              </div>
            ))
          : data && (
              <>
                <StatTile type="employee" label="Employee responses" value={fmtNum(e.total)} sub={<>{fmtNum(e.last15.responses)} in last 15 days · <Delta value={e.change.responses} /></>} />
                <StatTile type="client" label="Client responses" value={fmtNum(c.total)} sub={<>{fmtNum(c.last15.responses)} in last 15 days · <Delta value={c.change.responses} /></>} />
                <StatTile type="employee" label="Employee satisfaction" value={e.average === null ? "—" : `${fmtRating(e.average)}`} sub={<>Last 15 days {fmtRating(e.last15.average)} · <Delta value={e.change.average} digits={2} /></>} />
                <StatTile type="client" label="Client satisfaction" value={c.average === null ? "—" : `${fmtRating(c.average)}`} sub={<>Last 15 days {fmtRating(c.last15.average)} · <Delta value={c.change.average} digits={2} /></>} />
              </>
            )}
      </div>

      {noData && (
        <Panel className="mt-6">
          <EmptyState title="No feedback yet" action={publicUrl && (
            <div className="flex flex-wrap justify-center gap-2">
              <a className="btn btn-secondary btn-sm" href={`${publicUrl}/employee`} target="_blank" rel="noreferrer">Employee survey <ExternalLink className="size-3.5" /></a>
              <a className="btn btn-secondary btn-sm" href={`${publicUrl}/client`} target="_blank" rel="noreferrer">Client survey <ExternalLink className="size-3.5" /></a>
            </div>
          )}>
            Responses will appear here as soon as they're submitted. Share the survey links or send invitations from Email campaigns.
          </EmptyState>
        </Panel>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title="Response trend"
          subtitle={trend.length && data?.trend?.length > 45 ? "Responses per week" : "Responses per day"}
          actions={
            <div className="flex rounded-md border border-line-strong p-0.5" role="group" aria-label="Time range">
              {[30, 90, 180].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays(d)}
                  aria-pressed={days === d}
                  className={`rounded px-3 py-1 text-[13px] font-medium ${days === d ? "bg-brand text-white" : "text-ink-2 hover:bg-paper"}`}
                >
                  {d}d
                </button>
              ))}
            </div>
          }
        >
          {loading && !data ? (
            <Skeleton className="h-60 w-full" />
          ) : (
            <LineChart
              ariaLabel="Employee and client responses over time"
              series={[{ key: "employee", ...SERIES.employee }, { key: "client", ...SERIES.client }]}
              data={trend}
              yFormat={(v) => Math.round(v)}
            />
          )}
        </Panel>

        <Panel title="Last 15 days vs previous 15">
          {!data ? (
            <LoadingBlock rows={5} />
          ) : (
            <table className="w-full text-[13.5px]">
              <thead>
                <tr className="text-left text-[12px] uppercase tracking-[0.06em] text-muted">
                  <th className="pb-3 font-semibold" />
                  <th className="pb-3 text-right font-semibold">Employee</th>
                  <th className="pb-3 text-right font-semibold">Client</th>
                </tr>
              </thead>
              <tbody className="[&_td]:border-t [&_td]:border-line [&_td]:py-3">
                <tr>
                  <td>Responses</td>
                  <td className="text-right font-semibold tabular-nums text-ink">{fmtNum(e.last15.responses)}</td>
                  <td className="text-right font-semibold tabular-nums text-ink">{fmtNum(c.last15.responses)}</td>
                </tr>
                <tr>
                  <td className="text-muted">Previous 15 days</td>
                  <td className="text-right tabular-nums">{fmtNum(e.previous15.responses)}</td>
                  <td className="text-right tabular-nums">{fmtNum(c.previous15.responses)}</td>
                </tr>
                <tr>
                  <td>Avg. rating</td>
                  <td className="text-right font-semibold tabular-nums text-ink">{fmtRating(e.last15.average)}</td>
                  <td className="text-right font-semibold tabular-nums text-ink">{fmtRating(c.last15.average)}</td>
                </tr>
                <tr>
                  <td className="text-muted">Change</td>
                  <td className="text-right"><Delta value={e.change.average} digits={2} /></td>
                  <td className="text-right"><Delta value={c.change.average} digits={2} /></td>
                </tr>
                <tr>
                  <td>Invitations sent</td>
                  <td colSpan={2} className="text-right tabular-nums">
                    {fmtNum(data.invitations.sentLast15)} sent
                    {data.invitations.completionRate !== null && ` · ${fmtPct(data.invitations.completionRate)} completed`}
                  </td>
                </tr>
              </tbody>
            </table>
          )}
        </Panel>
      </div>

      <Panel
        className="mt-6"
        title="Recent submissions"
        bodyClassName=""
        actions={
          <Link to="/admin/analytics" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-brand">
            Analytics <ArrowRight className="size-4" />
          </Link>
        }
      >
        {!data ? (
          <LoadingBlock />
        ) : data.recent.length === 0 ? (
          <EmptyState title="No submissions yet" />
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Survey</th>
                  <th>Respondent</th>
                  <th>Avg. rating</th>
                  <th>Comment</th>
                  <th className="text-right">Submitted</th>
                </tr>
              </thead>
              <tbody>
                {data.recent.map((r) => (
                  <tr key={r.id} className="hover:bg-[#fbfaf7]">
                    <td><SurveyBadge type={r.surveyType} /></td>
                    <td>
                      <Link to={`/admin/responses/${r.surveyType}?open=${r.id}`} className="font-semibold text-ink hover:text-brand">{r.name}</Link>
                      <span className="block text-[12.5px] text-muted">{r.email}</span>
                    </td>
                    <td><RatingPill value={r.ratingAverage} /></td>
                    <td>{r.hasComment ? <MessageSquareText className="size-4 text-dove" aria-label="Has comment" /> : <span className="text-muted">—</span>}</td>
                    <td className="whitespace-nowrap text-right text-muted">{relative(r.submittedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
