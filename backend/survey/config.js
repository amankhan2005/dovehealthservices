// Survey portal configuration, read once from the environment.
// Secrets are never hard-coded: the module refuses to start without them.

const env = process.env;

function bool(value, fallback) {
  if (value === undefined || value === "") return fallback;
  return ["1", "true", "yes", "on"].includes(String(value).toLowerCase());
}

function int(value, fallback) {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
}

function list(value) {
  return String(value || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

const isProduction = env.NODE_ENV === "production";

export const config = {
  isProduction,
  isTest: env.NODE_ENV === "test",

  // Public URL of the survey portal (main website domain + /survey), used to build
  // invitation links: <publicUrl>/employee?invite=… and <publicUrl>/client?invite=…
  publicUrl: (env.SURVEY_PUBLIC_URL || "http://localhost:5173/survey").replace(/\/$/, ""),

  // Browser origins allowed to call the survey API.
  origins: list(env.SURVEY_PORTAL_ORIGINS),

  // Auth
  jwtSecret: env.SURVEY_JWT_SECRET || "",
  sessionHours: int(env.SURVEY_SESSION_HOURS, 8),
  sessionIdleMinutes: int(env.SURVEY_SESSION_IDLE_MINUTES, 30),
  // Revealing full contact details, exporting them and managing admin accounts need
  // the password re-entered for each action; the one-time confirmation expires after
  // this many minutes if unused.
  reauthMinutes: int(env.SURVEY_REAUTH_MINUTES, 2),
  // When true, Super Admins must set up two-factor sign-in before using the dashboard.
  require2fa: bool(env.SURVEY_REQUIRE_2FA, false),
  // Session cookie: HttpOnly, SameSite=Strict, host-only on the API's own domain.
  // Always Secure in production. SURVEY_DEV_INSECURE_COOKIE=true only for plain-http
  // local development in browsers that refuse Secure cookies on http://localhost.
  cookieSecure: isProduction || !bool(env.SURVEY_DEV_INSECURE_COOKIE, false),
  // Shared secret for Netlify's signed proxy (frontend/netlify.toml: signed = "SURVEY_PROXY_SECRET").
  // When set, sign-in and dashboard requests must arrive through the Netlify proxy, and the
  // visitor's IP is taken from Netlify's header (for rate limits and audit logs).
  proxySecret: env.SURVEY_PROXY_SECRET || "",
  maxLoginAttempts: int(env.SURVEY_MAX_LOGIN_ATTEMPTS, 5),
  lockoutMinutes: int(env.SURVEY_LOCKOUT_MINUTES, 15),
  minPasswordLength: 12,

  // Field-level encryption for contact details (32-byte keys, base64)
  encryptionKey: env.SURVEY_DATA_ENCRYPTION_KEY || "",
  hashKey: env.SURVEY_DATA_HASH_KEY || "",

  // Email
  // log    → nothing leaves the server; messages are printed (default, safe for development)
  // memory → kept in memory (automated tests)
  // resend → real delivery through Resend (production only, opt-in)
  emailTransport: (env.SURVEY_EMAIL_TRANSPORT || "log").toLowerCase(),
  emailFrom: env.SURVEY_EMAIL_FROM || "Dove Health <surveys@dovehealthservices.com>",
  emailReplyTo: env.SURVEY_EMAIL_REPLY_TO || "",
  resendApiKey: env.RESEND_API_KEY || "",
  resendWebhookSecret: env.RESEND_WEBHOOK_SECRET || "",

  // Scheduler
  schedulerEnabled: bool(env.SURVEY_SCHEDULER_ENABLED, true),
  schedulerIntervalMs: int(env.SURVEY_SCHEDULER_INTERVAL_MS, 60_000),
  defaultIntervalDays: 15,
  maxSendAttempts: int(env.SURVEY_MAX_SEND_ATTEMPTS, 5),
  sendBatchSize: int(env.SURVEY_SEND_BATCH_SIZE, 50),
  invitationTtlDays: int(env.SURVEY_INVITATION_TTL_DAYS, 30),
  // Public links: the same email address can submit the same survey once per this many hours
  // (0 = no limit). Invitation links are single-use regardless.
  resubmitHours: int(env.SURVEY_RESUBMIT_HOURS, 24),
  // An address that was sent an individual survey link isn't sent the same link again within this window.
  linkResendHours: int(env.SURVEY_LINK_RESEND_HOURS, 24),

  // Retention: delete survey responses older than N days. 0 = keep (default).
  responseRetentionDays: int(env.SURVEY_RESPONSE_RETENTION_DAYS, 0),
  auditRetentionDays: int(env.SURVEY_AUDIT_RETENTION_DAYS, 0),
};

// "__Host-" cookies must be Secure, Path=/ and have no Domain, so no other
// subdomain can set or overwrite them.
export const SESSION_COOKIE = config.cookieSecure ? "__Host-dove_admin_session" : "dove_admin_session";

const KEY_RE = /^[A-Za-z0-9+/]{43}=$/; // 32 bytes, base64

export function validateConfig() {
  const problems = [];
  if (!config.jwtSecret || config.jwtSecret.length < 32) {
    problems.push("SURVEY_JWT_SECRET must be set (at least 32 characters).");
  }
  if (!KEY_RE.test(config.encryptionKey)) {
    problems.push("SURVEY_DATA_ENCRYPTION_KEY must be a base64-encoded 32-byte key.");
  }
  if (!KEY_RE.test(config.hashKey)) {
    problems.push("SURVEY_DATA_HASH_KEY must be a base64-encoded 32-byte key.");
  }
  if (config.proxySecret && config.proxySecret.length < 32) {
    problems.push("SURVEY_PROXY_SECRET must be at least 32 characters (generate it with npm run survey:gen-secrets).");
  }
  if (!["log", "memory", "resend"].includes(config.emailTransport)) {
    problems.push("SURVEY_EMAIL_TRANSPORT must be one of: log, memory, resend.");
  }
  if (config.emailTransport === "resend" && !config.resendApiKey) {
    problems.push("RESEND_API_KEY is required when SURVEY_EMAIL_TRANSPORT=resend.");
  }
  if (config.isProduction && !config.publicUrl.startsWith("https://")) {
    problems.push("SURVEY_PUBLIC_URL must be an https:// URL in production.");
  }
  if (config.isProduction && !/^https:\/\/[^/]+\/survey$/.test(config.publicUrl)) {
    problems.push("SURVEY_PUBLIC_URL must be the main website's domain followed by /survey (e.g. https://dovehealthservices.com/survey).");
  }
  return problems;
}
