export const SURVEY_LABEL = { employee: "Employee", client: "Client" };

const dateFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
const shortFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

export const fmtDate = (d) => (d ? dateFmt.format(new Date(d)) : "—");
export const fmtDateTime = (d) => (d ? dateTimeFmt.format(new Date(d)) : "—");
export const fmtShort = (d) => (d ? shortFmt.format(new Date(typeof d === "string" && d.length === 10 ? `${d}T12:00:00` : d)) : "—");
export const fmtRating = (n) => (n === null || n === undefined ? "—" : Number(n).toFixed(2));
export const fmtNum = (n) => (n === null || n === undefined ? "—" : new Intl.NumberFormat("en-US").format(n));
export const fmtPct = (n) => (n === null || n === undefined ? "—" : `${Math.round(n * 100)}%`);

export function relative(d) {
  if (!d) return "—";
  const diff = new Date(d).getTime() - Date.now();
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (abs < 3600_000) return rtf.format(Math.round(diff / 60_000), "minute");
  if (abs < 86_400_000) return rtf.format(Math.round(diff / 3600_000), "hour");
  return rtf.format(Math.round(diff / 86_400_000), "day");
}

export function signed(n, digits = 0) {
  if (n === null || n === undefined) return "—";
  const v = Number(n).toFixed(digits);
  return n > 0 ? `+${v}` : v;
}

// ---- Explicit-time-zone formatting (appointment enquiries) ----
// Instants (e.g. when an enquiry was received) are shown in the organisation's time zone,
// never the viewer's browser zone, so every admin sees the same calendar day.
// Date-only values (e.g. a requested appointment date "2026-12-23") are calendar dates,
// not instants: they are formatted as-is and never converted through UTC.
const zoned = new Map();
function zonedFmt(timeZone, withTime) {
  const key = `${timeZone}|${withTime}`;
  if (!zoned.has(key)) {
    zoned.set(
      key,
      new Intl.DateTimeFormat("en-US", {
        timeZone,
        month: "short",
        day: "numeric",
        year: "numeric",
        ...(withTime ? { hour: "numeric", minute: "2-digit", timeZoneName: "short" } : {}),
      })
    );
  }
  return zoned.get(key);
}
export function fmtInstantIn(d, timeZone = "America/New_York") {
  if (!d) return "—";
  const date = new Date(d);
  return Number.isNaN(date.getTime()) ? "—" : zonedFmt(timeZone, true).format(date);
}
export function fmtDateIn(d, timeZone = "America/New_York") {
  if (!d) return "—";
  const date = new Date(d);
  return Number.isNaN(date.getTime()) ? "—" : zonedFmt(timeZone, false).format(date);
}
const calendarFmt = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric", year: "numeric" });
export function fmtCalendarDate(ymd) {
  const m = typeof ymd === "string" && /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return ymd || "—";
  return calendarFmt.format(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])));
}
// "6 days 23 hours left" style countdown to an instant.
export function timeLeft(until, now = Date.now()) {
  const ms = new Date(until).getTime() - now;
  if (!Number.isFinite(ms)) return "—";
  if (ms <= 0) return "Due for removal";
  const mins = Math.floor(ms / 60_000);
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  if (d > 0) return `${d} day${d === 1 ? "" : "s"}${h ? ` ${h} hr` : ""} left`;
  if (h > 0) return `${h} hr${m ? ` ${m} min` : ""} left`;
  return `${Math.max(1, m)} min left`;
}
