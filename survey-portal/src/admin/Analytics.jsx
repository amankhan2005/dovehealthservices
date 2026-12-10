import { useState } from "react";
import { Download, FileSpreadsheet, Info } from "lucide-react";
import { api, download, qs } from "../lib/api";
import { fmtNum, fmtPct, fmtRating, fmtShort, signed } from "../lib/format";
import { BarList, ColumnChart, Distribution, LineChart, SERIES, useBucketed } from "../charts/Charts";
import { Badge, Button, EmptyState, ErrorState, LoadingBlock, Panel, Skeleton, useAsync, useToast } from "../components/ui";
import { PageHeader } from "./AdminLayout";

const RANGES = [
  ["30", "Last 30 days"],
  ["90", "Last 90 days"],
  ["180", "Last 6 months"],
  ["365", "Last 12 months"],
  ["all", "All time"],
];
const TYPE_KEYS = ["employee"];
const CLIENT_KEYS = ["client"];

function Tile({ label, value, sub }) {
  return (
    <div className="panel p-5">
      <p className="text-[13px] font-medium text-muted">{label}</p>
      <p className="mt-2 text-[1.75rem] font-semibold leading-none tracking-[-0.02em] tabular-nums text-ink">{value}</p>
      {sub && <p className="mt-2 text-[12.5px] text-muted">{sub}</p>}
    </div>
  );
}

function QuestionCard({ q, color }) {
  return (
    <li className="border-b border-line py-5 first:pt-0 last:border-0 last:pb-0">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="eyebrow mb-1 text-[11.5px]">{q.category}</p>
          <p className="text-[14.5px] font-semibold text-ink">{q.prompt}</p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-muted">
            {fmtNum(q.responses)} answers
            {!q.enabled && <Badge tone="warn">No longer asked</Badge>}
            {q.versions?.length > 1 && <Badge>Wording edited (v{q.versions.join(", v")})</Badge>}
          </p>
        </div>
        {q.type === "rating" && (
          <div className="text-right">
            <p className="text-[1.5rem] font-semibold leading-none tabular-nums text-ink">{fmtRating(q.average)}</p>
            <p className="mt-1 text-[12px] text-muted">average of 5</p>
          </div>
        )}
      </div>
      {q.type === "rating" && <Distribution counts={q.distribution} />}
      {(q.type === "single_choice" || q.type === "multi_choice") &&
        (q.options?.length ? (
          <BarList
            color={color}
            max={Math.max(q.responses, 1)}
            format={(v) => `${v} · ${Math.round((v / Math.max(q.responses, 1)) * 100)}%`}
            items={q.options.map((o) => ({ key: o.value, label: o.label, value: o.count }))}
          />
        ) : (
          <p className="text-[13px] text-muted">No answers in this period.</p>
        ))}
      {q.type === "text" && <p className="text-[13px] text-muted">Written answers — read them in the feedback list or the export. Recurring themes are summarised below.</p>}
    </li>
  );
}

function SurveyReport({ type, days }) {
  const color = SERIES[type].color;
  const { data, loading, error, reload } = useAsync(() => api.get(`/admin/analytics/${type}${qs({ days })}`), [type, days]);
  const trend = useBucketed(data?.trend, type === "employee" ? TYPE_KEYS : CLIENT_KEYS);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading && !data) {
    return (
      <div className="grid gap-4 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 w-full" />)}
        <Skeleton className="h-72 w-full sm:col-span-4" />
      </div>
    );
  }

  const { summary, periods, categories, questions, themes } = data;
  const ch = periods.change;
  const ratingQs = questions.filter((q) => q.type === "rating");
  const otherQs = questions.filter((q) => q.type !== "rating");

  return (
    <div className={loading ? "opacity-60 transition-opacity" : ""}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile label="Responses" value={fmtNum(summary.responses)} sub={`${fmtShort(data.range.from)} – ${fmtShort(data.range.to)}`} />
        <Tile label="Overall satisfaction" value={fmtRating(summary.average)} sub={`From ${fmtNum(summary.ratings)} rating answers`} />
        <Tile label="Written feedback" value={fmtNum(summary.comments)} sub="Responses with an additional comment" />
        <Tile
          label="Invitation completion"
          value={fmtPct(summary.completionRate)}
          sub={summary.invitationsSent ? `${fmtNum(summary.invitationsCompleted)} of ${fmtNum(summary.invitationsSent)} invitations` : "No invitations sent in this period"}
        />
      </div>

      {summary.responses === 0 && (
        <Panel className="mt-6">
          <EmptyState title="No responses in this period">Choose a longer time range, or share the survey to start collecting feedback.</EmptyState>
        </Panel>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-5">
        <Panel
          className="xl:col-span-3"
          title="15-day comparison"
          subtitle="Average rating for each 15-day period, most recent on the right"
        >
          <ColumnChart
            ariaLabel="Average rating per 15-day period"
            color={color}
            max={5}
            format={(v) => v.toFixed(2)}
            data={periods.periods.map((p, i) => ({
              key: i,
              label: fmtShort(new Date(new Date(p.start).getTime() + 86_400_000)),
              sub: `n=${p.responses}`,
              value: p.average ?? undefined,
              tooltip: (
                <>
                  <p className="font-semibold text-ink">{fmtShort(p.start)} – {fmtShort(p.end)}</p>
                  <p>Average {fmtRating(p.average)} · {p.responses} responses</p>
                  {p.categories.slice(0, 5).map((c) => (
                    <p key={c.category} className="flex justify-between gap-3"><span>{c.category}</span><span className="tabular-nums">{fmtRating(c.average)}</span></p>
                  ))}
                </>
              ),
            }))}
          />
          <p className="mt-3 border-t border-line pt-3 text-[13.5px]">
            Latest period vs previous:{" "}
            <strong className="text-ink">{ch.average === null ? "not enough data" : `${signed(ch.average, 2)} points`}</strong>
            {" · "}
            <strong className="text-ink">{signed(ch.responses)} responses</strong>
          </p>
        </Panel>

        <Panel className="xl:col-span-2" title="Category averages" subtitle="Average rating by topic (1–5)">
          {categories.length ? (
            <BarList color={color} items={categories.map((c) => ({ key: c.category, label: c.category, value: c.average, meta: `${c.ratings} ratings` }))} />
          ) : (
            <p className="text-[13.5px] text-muted">No ratings yet.</p>
          )}
        </Panel>
      </div>

      <Panel className="mt-6" title="Responses over time" subtitle={data.trend.length > 45 ? "Per week" : "Per day"}>
        <LineChart ariaLabel="Responses over time" series={[{ key: type, ...SERIES[type] }]} data={trend} yFormat={(v) => Math.round(v)} height={200} />
      </Panel>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Rating questions" subtitle="Question-level averages and how answers are spread">
          {ratingQs.length ? <ul>{ratingQs.map((q) => <QuestionCard key={q.questionId} q={q} color={color} />)}</ul> : <p className="text-muted">No rating questions.</p>}
        </Panel>
        <div className="space-y-6">
          {otherQs.length > 0 && (
            <Panel title="Choice and written questions">
              <ul>{otherQs.map((q) => <QuestionCard key={q.questionId} q={q} color={color} />)}</ul>
            </Panel>
          )}
          <Panel
            title="Recurring themes"
            subtitle={`From ${fmtNum(themes.analysed)} responses with written feedback`}
          >
            {themes.themes.length ? (
              <>
                <table className="w-full text-[13.5px]">
                  <thead>
                    <tr className="text-left text-[12px] uppercase tracking-[0.06em] text-muted">
                      <th className="pb-2 font-semibold">Theme</th>
                      <th className="pb-2 text-right font-semibold">Mentions</th>
                      <th className="pb-2 text-right font-semibold">Avg. rating</th>
                    </tr>
                  </thead>
                  <tbody className="[&_td]:border-t [&_td]:border-line [&_td]:py-2.5">
                    {themes.themes.map((t) => (
                      <tr key={t.name}>
                        <td className="text-ink">
                          {t.name}
                          <span className="mt-1 block h-1.5 rounded-full bg-[#f0eee8]"><span className="block h-full rounded-full" style={{ width: `${t.share * 100}%`, background: color }} /></span>
                        </td>
                        <td className="text-right tabular-nums">{t.mentions} <span className="text-muted">({Math.round(t.share * 100)}%)</span></td>
                        <td className="text-right tabular-nums">{fmtRating(t.averageRating)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {themes.keywords.length > 0 && (
                  <div className="mt-4 border-t border-line pt-4">
                    <p className="mb-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">Frequent words</p>
                    <div className="flex flex-wrap gap-1.5">
                      {themes.keywords.map((k) => <Badge key={k.word}>{k.word} · {k.count}</Badge>)}
                    </div>
                  </div>
                )}
                <p className="mt-4 flex gap-2 text-[12.5px] text-muted">
                  <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  Themes are detected by keywords, so treat them as a pointer to read the comments rather than a precise count.
                </p>
              </>
            ) : (
              <p className="text-[13.5px] text-muted">No written feedback in this period.</p>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}

function Comparison({ days }) {
  const { data, loading, error, reload } = useAsync(() => api.get(`/admin/analytics/compare${qs({ days })}`), [days]);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading && !data) return <LoadingBlock rows={8} />;

  const periods = data.employee.periods.map((p, i) => ({
    x: p.end,
    label: fmtShort(p.end),
    employee: p.average,
    client: data.client.periods[i]?.average ?? null,
    eN: p.responses,
    cN: data.client.periods[i]?.responses ?? 0,
  }));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        {["employee", "client"].map((t) => (
          <div key={t} className="panel p-5">
            <p className="flex items-center gap-2 text-[13px] font-medium text-muted">
              <span className="size-2 rounded-full" style={{ background: SERIES[t].color }} aria-hidden="true" />
              {SERIES[t].label} survey
            </p>
            <div className="mt-3 flex items-end gap-8">
              <div>
                <p className="text-[1.9rem] font-semibold leading-none tabular-nums text-ink">{fmtRating(data[t].average)}</p>
                <p className="mt-1 text-[12.5px] text-muted">average rating</p>
              </div>
              <div>
                <p className="text-[1.9rem] font-semibold leading-none tabular-nums text-ink">{fmtNum(data[t].responses)}</p>
                <p className="mt-1 text-[12.5px] text-muted">responses</p>
              </div>
            </div>
            <div className="mt-5">
              <Distribution counts={data[t].distribution} />
            </div>
          </div>
        ))}
      </div>
      <Panel title="Satisfaction by 15-day period" subtitle="Average rating (1–5) for each audience">
        <LineChart
          ariaLabel="Employee and client average rating per 15-day period"
          series={[{ key: "employee", ...SERIES.employee }, { key: "client", ...SERIES.client }]}
          data={periods}
          yDomain={[1, 5]}
          yFormat={(v) => (Number.isInteger(v) ? v : v.toFixed(2))}
          tooltipExtra={(d) => <p className="mt-1 text-muted">n = {d.eN} employee · {d.cN} client</p>}
        />
      </Panel>
    </div>
  );
}

export default function Analytics() {
  const [tab, setTab] = useState("employee");
  const [days, setDays] = useState("90");
  const [busy, setBusy] = useState(null);
  const toast = useToast();

  async function exportFile(kind) {
    setBusy(kind);
    try {
      const to = new Date().toISOString().slice(0, 10);
      const from = days === "all" ? "2000-01-01" : new Date(Date.now() - Number(days) * 86_400_000).toISOString().slice(0, 10);
      if (kind === "analytics") await download(`/admin/exports/analytics.xlsx${qs({ type: tab, days })}`);
      else await download(`/admin/exports/responses.${kind}${qs({ type: tab, from, to })}`);
      toast("Export downloaded.");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Reports"
        title="Analytics & reports"
        description="Question and category averages, 15-day comparisons and recurring themes, calculated from submitted responses."
        actions={
          tab !== "compare" && (
            <>
              <Button variant="secondary" size="sm" loading={busy === "analytics"} onClick={() => exportFile("analytics")}><FileSpreadsheet className="size-4" /> Report (Excel)</Button>
              <Button variant="secondary" size="sm" loading={busy === "csv"} onClick={() => exportFile("csv")}><Download className="size-4" /> Responses (CSV)</Button>
            </>
          )
        }
      />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-md border border-line-strong bg-white p-0.5" role="tablist" aria-label="Survey">
          {[["employee", "Employee"], ["client", "Client"], ["compare", "Employee vs client"]].map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={`rounded px-4 py-1.5 text-[13.5px] font-medium ${tab === k ? "bg-brand text-white" : "text-ink-2 hover:bg-paper"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <select className="input w-auto min-w-44 bg-white" aria-label="Time range" value={days} onChange={(e) => setDays(e.target.value)}>
          {RANGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      {tab === "compare" ? <Comparison days={days} /> : <SurveyReport key={tab} type={tab} days={days} />}
    </>
  );
}
