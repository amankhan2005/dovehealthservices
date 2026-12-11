// Calendar-day arithmetic in an IANA time zone (no library). Cool-down periods count
// whole days: a form submitted at any time on the 11th with a 15-day cool-down opens
// again at midnight at the start of the 26th, in the organisation's time zone.

function partsIn(date, timeZone) {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const p = Object.fromEntries(fmt.formatToParts(date).map((x) => [x.type, x.value]));
  return { year: +p.year, month: +p.month, day: +p.day, hour: +p.hour, minute: +p.minute, second: +p.second };
}

// Milliseconds the zone is ahead of UTC at this instant.
function offsetMs(date, timeZone) {
  const p = partsIn(date, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

// The instant of local midnight at the start of (the local date of `date`) + `days`.
export function startOfDayPlus(date, days, timeZone) {
  const p = partsIn(date, timeZone);
  const wall = Date.UTC(p.year, p.month - 1, p.day + days, 0, 0, 0);
  // Two passes settle the offset across daylight-saving changes.
  let t = wall - offsetMs(new Date(wall), timeZone);
  t = wall - offsetMs(new Date(t), timeZone);
  return new Date(t);
}

// Local calendar date (YYYY-MM-DD) of an instant.
export function localDate(date, timeZone) {
  const p = partsIn(date, timeZone);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}
