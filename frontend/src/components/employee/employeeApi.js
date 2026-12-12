// Employee portal ↔ API. Same origin on purpose: /api/survey/employee/* on
// employee.dovehealthservices.com is forwarded to the API by Netlify's signed proxy
// (vite.config.js does the same in development), so the Google sign-in session is a
// first-party HttpOnly cookie on the employee subdomain that this code never sees. The per-session CSRF token is kept in memory only.
// Identity is never sent from here: the server takes it from Google's verified token.

const ROOT = "/api/survey/employee";
export const GOOGLE_SIGN_IN_URL = `${ROOT}/auth/google/start`;

let csrfToken = null;
export const setCsrfToken = (t) => {
  csrfToken = t || null;
};

export class EmployeeApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data || {};
    this.errors = data?.errors || {};
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// body: a plain object (sent as JSON) or FormData (a file upload; the browser sets the
// multipart Content-Type and boundary itself).
export async function employeeApi(path, { method = "GET", body } = {}) {
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  const send = () =>
    fetch(`${ROOT}${path}`, {
      method,
      credentials: "same-origin",
      headers: {
        Accept: "application/json",
        ...(body !== undefined && !isForm ? { "Content-Type": "application/json" } : {}),
        ...(method !== "GET" && csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
      },
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  let res;
  try {
    res = await send();
    // The API may be waking up behind the proxy: retry a read once.
    if (method === "GET" && (res.status === 502 || res.status === 504)) {
      await sleep(2000);
      res = await send();
    }
  } catch {
    throw new EmployeeApiError("We couldn't reach the server. Check your connection and try again.", 0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new EmployeeApiError(data?.message || `Request failed (${res.status}).`, res.status, data);
  return data;
}

// "2026-12-26" (a calendar date in the organisation's time zone) → "Saturday, December 26, 2026"
export function formatCalendarDate(ymd, { weekday = true } = {}) {
  if (!ymd) return "";
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { timeZone: "UTC", ...(weekday ? { weekday: "long" } : {}), month: "long", day: "numeric", year: "numeric" });
}

// An instant shown in the organisation's time zone.
export function formatInstant(iso, timeZone, withTime = false) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("en-US", {
    timeZone: timeZone || undefined,
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  });
}
