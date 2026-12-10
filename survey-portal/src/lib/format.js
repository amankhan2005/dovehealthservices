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
