// Hand-built SVG charts for the dashboard.
// Conventions (dataviz method): 2px lines, thin bars (≤24px) with 4px rounded
// data-ends, 2px surface gaps between touching fills, recessive grid/axes,
// one y-axis, legend for ≥2 series plus direct end labels, hover tooltips on
// every mark, text in text colours (never the series colour), and a table
// view so nothing relies on colour alone.

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { fmtShort } from "../lib/format";

export const SERIES = {
  employee: { label: "Employee", color: "#1f5f9e" },
  client: { label: "Client", color: "#c0663a" },
};

// Diverging 1–5 rating scale: warm (low) → neutral → cool (high).
export const RATING_COLORS = ["#a8471c", "#dc9c78", "#c4c0b6", "#86a9cf", "#1f5f9e"];

const GRID = "#ebe8e1";
const AXIS_TEXT = "#5f6c7d";

function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!ref.current) return undefined;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

function niceMax(v) {
  if (v <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(v));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}

export function Legend({ items }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px] text-ink-2" aria-label="Legend">
      {items.map((s) => (
        <li key={s.label} className="inline-flex items-center gap-2">
          <span className="h-0.5 w-4 rounded-full" style={{ background: s.color, height: s.swatch === "box" ? 10 : 2, width: s.swatch === "box" ? 10 : 16, borderRadius: s.swatch === "box" ? 2 : 999 }} aria-hidden="true" />
          {s.label}
        </li>
      ))}
    </ul>
  );
}

function Tooltip({ x, y, width, children }) {
  const left = Math.min(Math.max(x + 14, 4), Math.max(4, width - 200));
  return (
    <div
      className="pointer-events-none absolute z-10 min-w-36 rounded-md border border-line bg-white px-3 py-2 text-[12.5px] text-ink-2 shadow-[0_8px_24px_-12px_rgba(15,37,64,0.35)]"
      style={{ left, top: Math.max(0, y - 10) }}
    >
      {children}
    </div>
  );
}

function TableToggle({ open, onToggle }) {
  return (
    <button type="button" onClick={onToggle} className="text-[12.5px] font-semibold text-brand underline-offset-4 hover:underline" aria-expanded={open}>
      {open ? "Hide table" : "View as table"}
    </button>
  );
}

// ---------------------------------------------------------------- line chart

/**
 * series: [{ key, label, color }]
 * data:   [{ x: string|Date, label?: string, [key]: number|null, ...extra }]
 * yDomain: [min,max] or undefined for 0..niceMax
 */
export function LineChart({ series, data, height = 240, yDomain, yFormat = (v) => v, tooltipExtra, ariaLabel, xFormat = fmtShort }) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState(null);
  const [table, setTable] = useState(false);
  const titleId = useId();

  const margin = { top: 14, right: 72, bottom: 28, left: 36 };
  const w = Math.max(width - margin.left - margin.right, 10);
  const h = height - margin.top - margin.bottom;

  const allValues = data.flatMap((d) => series.map((s) => d[s.key])).filter((v) => typeof v === "number");
  const [yMin, yMax] = yDomain || [0, niceMax(Math.max(1, ...allValues))];
  const ticks = yDomain ? [1, 2, 3, 4, 5].filter((t) => t >= yMin && t <= yMax) : [0, yMax / 4, yMax / 2, (3 * yMax) / 4, yMax];
  const x = (i) => (data.length <= 1 ? w / 2 : (i / (data.length - 1)) * w);
  const y = (v) => h - ((v - yMin) / (yMax - yMin || 1)) * h;

  const paths = series.map((s) => {
    let d = "";
    let pen = false;
    data.forEach((row, i) => {
      const v = row[s.key];
      if (typeof v !== "number") {
        pen = false;
        return;
      }
      d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
      pen = true;
    });
    const lastIndex = data.map((r) => r[s.key]).findLastIndex((v) => typeof v === "number");
    return { ...s, d, lastIndex };
  });

  const labelEvery = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(w / 80))));

  function onMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left - margin.left;
    const i = Math.round((px / w) * (data.length - 1));
    setHover(Math.min(Math.max(i, 0), data.length - 1));
  }

  const hovered = hover !== null ? data[hover] : null;

  return (
    <figure className="m-0">
      {series.length > 1 && (
        <div className="mb-3 flex items-center justify-between gap-3">
          <Legend items={series} />
          <TableToggle open={table} onToggle={() => setTable(!table)} />
        </div>
      )}
      {series.length === 1 && (
        <div className="mb-2 flex justify-end">
          <TableToggle open={table} onToggle={() => setTable(!table)} />
        </div>
      )}
      <div ref={ref} className="relative w-full" style={{ height }}>
        {width > 0 && (
          <svg width={width} height={height} role="img" aria-labelledby={titleId} onMouseMove={onMove} onMouseLeave={() => setHover(null)} className="block touch-pan-y">
            <title id={titleId}>{ariaLabel}</title>
            <g transform={`translate(${margin.left},${margin.top})`}>
              {ticks.map((t) => (
                <g key={t}>
                  <line x1={0} x2={w} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} />
                  <text x={-10} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill={AXIS_TEXT}>
                    {yFormat(t)}
                  </text>
                </g>
              ))}
              {data.map((d, i) =>
                i % labelEvery === 0 || i === data.length - 1 ? (
                  <text key={i} x={x(i)} y={h + 18} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"} fontSize={11} fill={AXIS_TEXT}>
                    {d.label || xFormat(d.x)}
                  </text>
                ) : null
              )}
              {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={0} y2={h} stroke="#9aa3ae" strokeWidth={1} strokeDasharray="3 3" />}
              {paths.map((p) => (
                <path key={p.key} d={p.d} fill="none" stroke={p.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
              ))}
              {/* Isolated single points need a marker to be visible */}
              {paths.map((p) =>
                data.map((row, i) => {
                  const v = row[p.key];
                  const prev = data[i - 1]?.[p.key];
                  const next = data[i + 1]?.[p.key];
                  if (typeof v !== "number" || typeof prev === "number" || typeof next === "number") return null;
                  return <circle key={`${p.key}-${i}`} cx={x(i)} cy={y(v)} r={3.5} fill={p.color} stroke="#fff" strokeWidth={2} />;
                })
              )}
              {hover !== null &&
                paths.map((p) =>
                  typeof data[hover][p.key] === "number" ? (
                    <circle key={p.key} cx={x(hover)} cy={y(data[hover][p.key])} r={4.5} fill={p.color} stroke="#fff" strokeWidth={2} />
                  ) : null
                )}
              {/* Direct end labels (≤4 series) */}
              {series.length > 1 &&
                paths.map((p) =>
                  p.lastIndex >= 0 ? (
                    <text key={p.key} x={x(p.lastIndex) + 8} y={y(data[p.lastIndex][p.key])} dy="0.32em" fontSize={11.5} fontWeight={600} fill="#44546a">
                      {p.label}
                    </text>
                  ) : null
                )}
            </g>
          </svg>
        )}
        {hovered && (
          <Tooltip x={margin.left + x(hover)} y={margin.top} width={width}>
            <p className="mb-1 font-semibold text-ink">{hovered.label || xFormat(hovered.x)}</p>
            {series.map((s) => (
              <p key={s.key} className="flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full" style={{ background: s.color }} />
                  {s.label}
                </span>
                <span className="font-semibold tabular-nums text-ink">{typeof hovered[s.key] === "number" ? yFormat(hovered[s.key]) : "—"}</span>
              </p>
            ))}
            {tooltipExtra?.(hovered)}
          </Tooltip>
        )}
      </div>
      {table && (
        <div className="mt-3 max-h-64 overflow-auto rounded-md border border-line">
          <table className="table text-[13px]">
            <thead>
              <tr>
                <th>Period</th>
                {series.map((s) => (
                  <th key={s.key}>{s.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((d, i) => (
                <tr key={i}>
                  <td>{d.label || xFormat(d.x)}</td>
                  {series.map((s) => (
                    <td key={s.key} className="tabular-nums">
                      {typeof d[s.key] === "number" ? yFormat(d[s.key]) : "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </figure>
  );
}

// ---------------------------------------------------------------- horizontal bars

/** items: [{ key, label, sublabel?, value (1–5 or count), meta? }] */
export function BarList({ items, max = 5, color = SERIES.employee.color, format = (v) => v?.toFixed(2), emptyLabel = "No data yet" }) {
  const [hover, setHover] = useState(null);
  return (
    <ul className="space-y-3.5">
      {items.map((it) => {
        const pct = typeof it.value === "number" ? Math.max(0, Math.min(1, it.value / max)) : 0;
        return (
          <li key={it.key} className="relative" onMouseEnter={() => setHover(it.key)} onMouseLeave={() => setHover(null)}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13.5px]">
              <span className="min-w-0 text-ink">
                <span className="line-clamp-2">{it.label}</span>
                {it.sublabel && <span className="block text-[12px] text-muted">{it.sublabel}</span>}
              </span>
              <span className="shrink-0 font-semibold tabular-nums text-ink">{typeof it.value === "number" ? format(it.value) : "—"}</span>
            </div>
            <div className="h-2.5 rounded-full bg-[#f0eee8]" title={it.meta}>
              {typeof it.value === "number" ? (
                <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct * 100}%`, background: color }} />
              ) : (
                <span className="sr-only">{emptyLabel}</span>
              )}
            </div>
            {hover === it.key && it.meta && (
              <div className="pointer-events-none absolute right-0 top-full z-10 mt-1 rounded-md border border-line bg-white px-2.5 py-1.5 text-[12px] text-ink-2 shadow-md">{it.meta}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

// ---------------------------------------------------------------- distribution

export function Distribution({ counts, labels = ["1", "2", "3", "4", "5"], showLegend = true, height = 12 }) {
  const total = counts.reduce((a, b) => a + b, 0);
  const [hover, setHover] = useState(null);
  if (!total) return <div className="h-3 rounded-full bg-[#f0eee8]" aria-label="No ratings yet" />;
  return (
    <div>
      <div className="relative flex gap-[2px]" style={{ height }} role="img" aria-label={counts.map((c, i) => `${i + 1}: ${c}`).join(", ")}>
        {counts.map((c, i) =>
          c ? (
            <div
              key={i}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              className="h-full first:rounded-l-[4px] last:rounded-r-[4px]"
              style={{ width: `${(c / total) * 100}%`, background: RATING_COLORS[i], minWidth: 3 }}
            />
          ) : null
        )}
        {hover !== null && (
          <div className="pointer-events-none absolute left-1/2 top-full z-10 mt-1.5 -translate-x-1/2 whitespace-nowrap rounded-md border border-line bg-white px-2.5 py-1.5 text-[12px] text-ink-2 shadow-md">
            <strong className="text-ink">
              {hover + 1} · {labels[hover]}
            </strong>{" "}
            — {counts[hover]} ({Math.round((counts[hover] / total) * 100)}%)
          </div>
        )}
      </div>
      {showLegend && (
        <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
          {counts.map((c, i) => (
            <li key={i} className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-[2px]" style={{ background: RATING_COLORS[i] }} aria-hidden="true" />
              {i + 1} {labels[i] !== String(i + 1) ? labels[i] : ""} <span className="tabular-nums text-ink-2">{Math.round((c / total) * 100)}%</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- columns

/** data: [{ key, label, value, sub? }] — single series, value on 0..max */
export function ColumnChart({ data, height = 200, max, color = SERIES.employee.color, format = (v) => v, ariaLabel, highlightLast = true }) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState(null);
  const titleId = useId();
  const margin = { top: 22, right: 8, bottom: 40, left: 8 };
  const w = Math.max(width - margin.left - margin.right, 10);
  const h = height - margin.top - margin.bottom;
  const top = max || niceMax(Math.max(1, ...data.map((d) => d.value || 0)));
  const band = w / Math.max(1, data.length);
  const barW = Math.min(24, band * 0.5);

  const path = (cx, v) => {
    const bh = Math.max(0, (v / top) * h);
    const x0 = cx - barW / 2;
    const y0 = h - bh;
    const r = Math.min(4, bh, barW / 2);
    return `M${x0},${h}V${y0 + r}Q${x0},${y0} ${x0 + r},${y0}H${x0 + barW - r}Q${x0 + barW},${y0} ${x0 + barW},${y0 + r}V${h}Z`;
  };

  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-labelledby={titleId} className="block">
          <title id={titleId}>{ariaLabel}</title>
          <g transform={`translate(${margin.left},${margin.top})`}>
            <line x1={0} x2={w} y1={h} y2={h} stroke="#d9d5cc" />
            {data.map((d, i) => {
              const cx = band * i + band / 2;
              const isLast = highlightLast && i === data.length - 1;
              return (
                <g key={d.key} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                  <rect x={band * i} y={0} width={band} height={h + 36} fill="transparent" />
                  {typeof d.value === "number" && d.value > 0 && <path d={path(cx, d.value)} fill={color} opacity={isLast || hover === i ? 1 : 0.55} />}
                  {typeof d.value === "number" && (
                    <text x={cx} y={h - (d.value / top) * h - 7} textAnchor="middle" fontSize={11.5} fontWeight={600} fill="#0f2540">
                      {format(d.value)}
                    </text>
                  )}
                  <text x={cx} y={h + 16} textAnchor="middle" fontSize={11} fill={AXIS_TEXT}>
                    {d.label}
                  </text>
                  {d.sub && (
                    <text x={cx} y={h + 30} textAnchor="middle" fontSize={10.5} fill="#8b95a3">
                      {d.sub}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      )}
      {hover !== null && data[hover]?.tooltip && (
        <Tooltip x={margin.left + band * hover + band / 2} y={0} width={width}>
          {data[hover].tooltip}
        </Tooltip>
      )}
    </div>
  );
}

// Groups daily rows into weekly buckets when the range is long.
export function useBucketed(trend, keys) {
  return useMemo(() => {
    if (!trend?.length) return [];
    if (trend.length <= 45) return trend.map((d) => ({ ...d, x: d.date }));
    const out = [];
    for (let i = 0; i < trend.length; i += 7) {
      const chunk = trend.slice(i, i + 7);
      const row = { x: chunk[0].date, label: `${fmtShort(chunk[0].date)}` };
      keys.forEach((k) => {
        row[k] = chunk.reduce((s, d) => s + (d[k] || 0), 0);
      });
      out.push(row);
    }
    return out;
  }, [trend, keys]);
}
