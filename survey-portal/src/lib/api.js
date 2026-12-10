// Thin client for the survey API.
//
// Same origin: the portal calls /api/survey on the website's own domain. In production
// Netlify forwards it to the API on Render (frontend/netlify.toml); in development the
// Vite dev server does (vite.config.js). So the admin session is a first-party HttpOnly
// cookie on the website's domain: this code never sees or stores the session token.
// The per-session CSRF token is kept in memory only and sent as X-CSRF-Token on
// state-changing requests. Public survey requests never send cookies.
// VITE_SURVEY_API_URL (an https origin) is only for unusual set-ups without the proxy.

const BASE = (import.meta.env.VITE_SURVEY_API_URL || "").replace(/\/$/, "");
export const API_ROOT = `${BASE}/api/survey`;

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data || {};
    this.errors = data?.errors || {};
  }
}

let csrfToken = null;
export const csrf = {
  set: (token) => {
    csrfToken = token || null;
  },
  clear: () => {
    csrfToken = null;
  },
};

let unauthorisedHandler = null;
export function onUnauthorised(fn) {
  unauthorisedHandler = fn;
}

// Called when the API asks for the password again (sensitive actions). Must resolve
// to the one-time step-up token from POST /auth/reauth, or null if the person cancels.
// The token stays in this function's memory and is used for that single retry.
let reauthHandler = null;
export function onReauthRequired(fn) {
  reauthHandler = fn;
}

function send(path, { method, body, headers = {} }) {
  const isPublic = path.startsWith("/public");
  const h = { Accept: "application/json", ...headers };
  if (body !== undefined) h["Content-Type"] = "application/json";
  if (!isPublic && method !== "GET" && csrfToken) h["X-CSRF-Token"] = csrfToken;
  return fetch(`${API_ROOT}${path}`, {
    method,
    headers: h,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    // Sign-in responses must be allowed to set the cookie, and admin requests to send it.
    credentials: isPublic ? "omit" : "include",
  });
}

async function readJson(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

// Returns the step-up token when the request should be retried after the password was confirmed.
async function handleFailure(res, data, { auth, quiet, retried }) {
  if (res.status === 403 && data?.code === "REAUTH_REQUIRED" && reauthHandler && !retried) {
    const token = await reauthHandler();
    if (token) return token;
    throw new ApiError("Password confirmation was cancelled.", 403, data);
  }
  if (res.status === 401 && auth && !quiet) unauthorisedHandler?.();
  throw new ApiError(data?.message || `Request failed (${res.status}).`, res.status, data);
}

// auth: false for sign-in (a 401 there means "wrong password", not "session ended").
// quiet: true to check for a session without showing "your session has ended".
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function request(path, { method = "GET", body, auth = true, quiet = false, retried = false, stepUp = null } = {}) {
  let res;
  try {
    res = await send(path, { method, body, headers: stepUp ? { "X-Reauth-Token": stepUp } : {} });
    // The API may be waking up behind the website's proxy: retry a read once.
    if (method === "GET" && (res.status === 502 || res.status === 504)) {
      await sleep(2000);
      res = await send(path, { method, body });
    }
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new ApiError("We couldn't reach the server. Check your connection and try again.", 0);
  }
  const data = await readJson(res);
  if (!res.ok) {
    const token = await handleFailure(res, data, { auth, quiet, retried });
    return request(path, { method, body, auth, quiet, retried: true, stepUp: token });
  }
  return data;
}

export const api = {
  get: (p, o) => request(p, { ...o, method: "GET" }),
  post: (p, body, o) => request(p, { ...o, method: "POST", body: body ?? {} }),
  put: (p, body, o) => request(p, { ...o, method: "PUT", body }),
  patch: (p, body, o) => request(p, { ...o, method: "PATCH", body }),
  del: (p, o) => request(p, { ...o, method: "DELETE" }),
};

// Authenticated file download (exports): fetch + blob, so nothing sensitive goes in a URL.
export async function download(path, stepUp = null) {
  const res = await send(path, { method: "GET", headers: stepUp ? { "X-Reauth-Token": stepUp } : {} });
  if (!res.ok) {
    const data = await readJson(res);
    const token = await handleFailure(res, data || { message: `Download failed (${res.status}).` }, { auth: true, quiet: false, retried: !!stepUp });
    return download(path, token);
  }
  const disposition = res.headers.get("Content-Disposition") || "";
  const name = /filename="?([^";]+)"?/.exec(disposition)?.[1] || "export";
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function qs(params) {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") s.set(k, String(v));
  });
  const str = s.toString();
  return str ? `?${str}` : "";
}
