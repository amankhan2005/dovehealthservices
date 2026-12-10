import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { ArrowDownRight, ArrowRight, ArrowUpRight, BarChart3, BriefcaseBusiness, CalendarCheck2, ExternalLink, HeartHandshake, MessageSquareText, Minus, SlidersHorizontal, Smile, Star } from "lucide-react";
import { api } from "../lib/api";
import { fmtNum, fmtPct, fmtRating, relative, signed } from "../lib/format";
import { EmptyState, ErrorState, LoadingBlock, Panel, Skeleton, SurveyBadge, useAsync } from "../components/ui";
import { useAuth } from "./AuthContext";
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

const TILES = {
  employee: { icon: BriefcaseBusiness, tile: "bg-linear-to-br from-sky-500 to-blue-600", strip: "from-sky-400 to-blue-600" },
  client: { icon: HeartHandshake, tile: "bg-linear-to-br from-orange-400 to-rose-500", strip: "from-orange-400 to-rose-500" },
  employeeScore: { icon: Star, tile: "bg-linear-to-br from-indigo-500 to-violet-600", strip: "from-indigo-400 to-violet-600" },
  clientScore: { icon: Smile, tile: "bg-linear-to-br from-emerald-500 to-teal-500", strip: "from-emerald-400 to-teal-500" },
};

function StatTile({ label, value, sub, type, kind }) {
  const t = TILES[kind];
  const Icon = t.icon;
  return (
    <div className="panel group relative overflow-hidden p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
      <span className={`absolute inset-x-0 top-0 h-1 bg-linear-to-r ${t.strip}`} aria-hidden="true" />
      <div className="flex items-start justify-between gap-3">
        <p className="flex items-center gap-2 text-[13px] font-medium text-muted">
          {type && <span className="size-2 rounded-full" style={{ background: SERIES[type].color }} aria-hidden="true" />}
          {label}
        </p>
        <span className={`tile size-10 shadow-md transition-transform duration-200 group-hover:scale-105 ${t.tile}`}><Icon className="size-5" aria-hidden="true" /></span>
      </div>
      <p className="mt-1 text-[2.1rem] font-semibold leading-none tracking-[-0.03em] tabular-nums text-ink">{value}</p>
      <p className="mt-3 text-[12.5px] text-muted">{sub}</p>
    </div>
  );
}

function QuickLink({ to, icon: Icon, tile, title, children, value }) {
  return (
    <Link to={to} className="panel group flex items-center gap-4 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
      <span className={`tile size-11 shadow-md ${tile}`}><Icon className="size-5" aria-hidden="true" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold text-ink">{title}</span>
        <span className="block truncate text-[12.5px] text-muted">{children}</span>
      </span>
      {value !== undefined && <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[13px] font-semibold tabular-nums text-indigo-700">{value}</span>}
      <ArrowRight className="size-4 text-line-strong transition-transform group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden="true" />
    </Link>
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
  const { can } = useAuth();
  const { data, loading, error, reload } = useAsync(() => api.get(`/admin/overview?days=${days}`), [days]);
  const enquiries = useAsync(() => (can("appointments:read") ? api.get("/admin/appointments?status=new") : Promise.resolve(null)), []);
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
                <StatTile kind="employee" type="employee" label="Employee responses" value={fmtNum(e.total)} sub={<>{fmtNum(e.last15.responses)} in last 15 days · <Delta value={e.change.responses} /></>} />
                <StatTile kind="client" type="client" label="Client responses" value={fmtNum(c.total)} sub={<>{fmtNum(c.last15.responses)} in last 15 days · <Delta value={c.change.responses} /></>} />
                <StatTile kind="employeeScore" type="employee" label="Employee satisfaction" value={e.average === null ? "—" : `${fmtRating(e.average)}`} sub={<>Last 15 days {fmtRating(e.last15.average)} · <Delta value={e.change.average} digits={2} /></>} />
                <StatTile kind="clientScore" type="client" label="Client satisfaction" value={c.average === null ? "—" : `${fmtRating(c.average)}`} sub={<>Last 15 days {fmtRating(c.last15.average)} · <Delta value={c.change.average} digits={2} /></>} />
              </>
            )}
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {can("appointments:read") && (
          <QuickLink to="/admin/appointments" icon={CalendarCheck2} tile="bg-linear-to-br from-emerald-500 to-teal-500" title="New appointment enquiries" value={enquiries.data ? enquiries.data.counts.new : "…"}>
            Booking requests waiting for follow-up
          </QuickLink>
        )}
        <QuickLink to="/admin/surveys" icon={SlidersHorizontal} tile="bg-linear-to-br from-pink-500 to-rose-500" title="Surveys">
          Links, on/off, sending and schedules
        </QuickLink>
        <QuickLink to="/admin/analytics" icon={BarChart3} tile="bg-linear-to-br from-violet-500 to-fuchsia-500" title="Analytics & reports">
          Question scores, 15-day comparison, exports
        </QuickLink>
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
            <div className="flex rounded-xl bg-paper-2 p-1" role="group" aria-label="Time range">
              {[30, 90, 180].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays(d)}
                  aria-pressed={days === d}
                  className={`rounded-lg px-3 py-1 text-[13px] font-semibold transition-all ${days === d ? "bg-white text-brand shadow-sm" : "text-muted hover:text-ink"}`}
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
