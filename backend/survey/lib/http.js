import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const badRequest = (msg, details) => new HttpError(400, msg, details);
export const notFound = (msg = "Not found") => new HttpError(404, msg);
export const forbidden = (msg = "You do not have permission to do this.") => new HttpError(403, msg);
export const conflict = (msg) => new HttpError(409, msg);

// Wrap async route handlers so rejections reach the error handler.
export const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Parse with a zod schema and turn failures into a 400 with field messages.
export function parse(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw badRequest("Please check the highlighted fields.", fieldErrors(result.error));
  }
  return result.data;
}

export function fieldErrors(error) {
  const out = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

// Error handler for the survey router: never leaks stack traces.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    return res.status(400).json({ ok: false, message: "Invalid request.", errors: fieldErrors(err) });
  }
  if (err instanceof HttpError) {
    // details.code → a machine-readable "code"; other details → field "errors".
    const { code, ...errors } = err.details || {};
    return res.status(err.status).json({ ok: false, message: err.message, ...(code ? { code } : {}), errors: Object.keys(errors).length ? errors : undefined });
  }
  if (err?.type === "entity.too.large") {
    return res.status(413).json({ ok: false, message: "Request is too large." });
  }
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ ok: false, message: "Malformed JSON." });
  }
  if (err?.name === "CastError") {
    return res.status(400).json({ ok: false, message: "Invalid identifier." });
  }
  if (err?.code === 11000) {
    return res.status(409).json({ ok: false, message: "That record already exists." });
  }
  console.error("[survey] unhandled error:", err);
  return res.status(500).json({ ok: false, message: "Something went wrong. Please try again." });
}

// Text sanitisation for free-text input: strip control characters, collapse
// excessive blank lines and trim. Output is always rendered escaped.
export function cleanText(value, max = 2000) {
  return String(value ?? "")
    .normalize("NFC")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);
}

export function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function escapeRegex(str = "") {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
