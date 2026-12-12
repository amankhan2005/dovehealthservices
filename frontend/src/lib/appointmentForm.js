// Book an Appointment form: the same rules the server applies
// (backend/survey/services/appointments.js). The server always re-checks; these give
// instant, field-level messages.

export const SERVICES = ["OMHC Services", "PRP Program", "Family Counseling", "Personal Counseling"];
export const TIMES = [
  { value: "", label: "No preference" },
  { value: "morning", label: "Morning" },
  { value: "afternoon", label: "Afternoon" },
  { value: "evening", label: "Evening" },
];
// Dates are checked in the practice's time zone (Baltimore), like the server.
export const TIME_ZONE = "America/New_York";
export const FIELDS = ["name", "email", "phone", "service", "date", "time", "message"];

const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M}'’ .,-]*$/u;
const EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/;
const PHONE_RE = /^\+?[0-9\s().-]+$/;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function todayIn(timeZone = TIME_ZONE, now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

export function addDays(ymd, days) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

function realDate(ymd) {
  const m = DATE_RE.exec(ymd);
  if (!m) return false;
  const [y, mo, d] = [+m[1], +m[2], +m[3]];
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
}

const single = (v) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "");

// The values sent to the server (trimmed).
export function clean(values) {
  return {
    name: single(values.name),
    email: single(values.email).toLowerCase(),
    phone: single(values.phone),
    service: single(values.service),
    date: single(values.date),
    time: single(values.time).toLowerCase(),
    message: typeof values.message === "string" ? values.message.replace(/\r\n?/g, "\n").trim() : "",
  };
}

/** One field's message, or "" when it's fine. */
export function validateField(field, values, { now = new Date() } = {}) {
  const v = clean(values);
  switch (field) {
    case "name":
      if (!v.name) return "Please enter your full name.";
      if (v.name.length < 2) return "Please enter your full name (at least 2 characters).";
      if (v.name.length > 100) return "Please keep your name under 100 characters.";
      if (!NAME_RE.test(v.name)) return "Please use letters, spaces, apostrophes, hyphens or periods only.";
      return "";
    case "email": {
      const local = v.email.split("@")[0] || "";
      if (!v.email) return "Please enter your email address.";
      if (v.email.length > 254 || local.length > 64 || v.email.includes("..") || !EMAIL_RE.test(v.email)) return "Please enter a valid email address, for example name@example.com.";
      return "";
    }
    case "phone": {
      const digits = v.phone.replace(/\D/g, "");
      if (!v.phone) return "Please enter your phone number.";
      if (v.phone.length > 25 || !PHONE_RE.test(v.phone)) return "Please enter a valid phone number, using digits and optionally + ( ) - or spaces.";
      if (v.phone.startsWith("+") ? digits.length < 8 || digits.length > 15 : digits.length < 10 || digits.length > 15) {
        return "Please enter a valid phone number: 10 digits for US numbers (e.g. 410-555-0123), or + and your country code.";
      }
      return "";
    }
    case "service":
      if (!v.service) return "Please choose a service.";
      if (!SERVICES.includes(v.service)) return "Please choose a service from the list.";
      return "";
    case "date": {
      const today = todayIn(TIME_ZONE, now);
      if (!v.date) return "Please choose your preferred appointment date.";
      if (!realDate(v.date)) return "Please choose a valid date.";
      if (v.date < today) return "The preferred date can't be in the past.";
      if (v.date > addDays(today, 365)) return "Please choose a date within the next 12 months.";
      return "";
    }
    case "time":
      if (v.time && !TIMES.some((t) => t.value === v.time)) return "Please choose a preferred time from the list.";
      return "";
    case "message":
      if (v.message.length > 2000) return "Please keep your message under 2,000 characters.";
      return "";
    default:
      return "";
  }
}

/** All messages: { field: message } for the fields with a problem. */
export function validateForm(values, opts) {
  const errors = {};
  for (const f of FIELDS) {
    const msg = validateField(f, values, opts);
    if (msg) errors[f] = msg;
  }
  return errors;
}

// A random key per form submission attempt: the server saves a request only once per key,
// so repeated clicks or a retry after a lost response never create duplicates.
export function newIdempotencyKey() {
  if (globalThis.crypto?.randomUUID) return `book-${globalThis.crypto.randomUUID()}`;
  return `book-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 12)}`;
}

// "2027-01-15" → "Friday, January 15, 2027" (a calendar date; never shifted by time zones).
export function prettyDate(ymd) {
  if (!realDate(ymd || "")) return ymd || "";
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric" });
}
