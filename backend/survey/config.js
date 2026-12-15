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
  // Admin Panel sign-in throttle (services/loginThrottle.js). Failed sign-ins are counted per
  // IP + account pair, per account (from any IP) and per IP (any account), each in a sliding
  // 15-minute window. Reaching a limit blocks that key for a while; every further lock of the
  // same key lasts twice as long, up to the cap. One employee's typos never block colleagues
  // on the same office IP; one attacker can't lock a real user out from another network.
  loginThrottle: {
    windowMinutes: 15,
    // One IP guessing one account: blocked after maxLoginAttempts failures, 1 min → 15 min cap.
    pairLimit: int(env.SURVEY_MAX_LOGIN_ATTEMPTS, 5),
    pairLockMinutes: 1,
    pairLockMaxMinutes: int(env.SURVEY_LOCKOUT_MINUTES, 15),
    // One account guessed from many IPs: 5 min → 60 min cap. Cleared by a password reset.
    accountLimit: int(env.SURVEY_LOGIN_ACCOUNT_LIMIT, 20),
    accountLockMinutes: 5,
    accountLockMaxMinutes: 60,
    // One IP trying many accounts (password spraying): 15 min → 60 min cap.
    ipLimit: int(env.SURVEY_LOGIN_IP_LIMIT, 50),
    ipLockMinutes: 15,
    ipLockMaxMinutes: 60,
  },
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

  // Website appointment requests (Book an Appointment page and the home page card).
  appointments: {
    // Customer confirmation + team notification emails. Same provider and sender as the
    // website's other emails (RESEND_API_KEY, EMAIL_FROM). Default: real delivery in
    // production when RESEND_API_KEY is set, otherwise log only (nothing is sent).
    // APPOINTMENT_EMAIL_TRANSPORT=log|memory|resend overrides it.
    emailTransport: (env.APPOINTMENT_EMAIL_TRANSPORT || (isProduction && env.RESEND_API_KEY ? "resend" : "log")).toLowerCase(),
    emailFrom: env.EMAIL_FROM || "onboarding@resend.dev",
    // Dates and times in the dashboard, emails and "not in the past" checks.
    timeZone: env.SURVEY_TIMEZONE || "America/New_York",
  },

  // Admin Panel accounts (Super Admin, Admin, Manager) stored in MongoDB.
  adminAccounts: {
    // bcrypt cost factor for admin passwords (tests use the minimum for speed).
    bcryptRounds: env.NODE_ENV === "test" ? 4 : Math.min(15, Math.max(12, int(env.ADMIN_BCRYPT_ROUNDS, 12))),
    // A temporary password (new account or reset) stops working after this many hours.
    tempPasswordHours: 24,
    // Invitations with the temporary password use the website's email settings (Resend,
    // EMAIL_FROM), like appointment confirmations. "log" sends nothing, so invitations fail
    // safely there (the account is not activated) until delivery is configured.
    emailTransport: (env.ADMIN_INVITE_EMAIL_TRANSPORT || env.APPOINTMENT_EMAIL_TRANSPORT || (isProduction && env.RESEND_API_KEY ? "resend" : "log")).toLowerCase(),
    emailFrom: env.EMAIL_FROM || "onboarding@resend.dev",
    // Sign-in page linked from invitations. Default: the main website's /admin/login.
    loginUrl: (env.ADMIN_PANEL_LOGIN_URL || "").replace(/\/+$/, ""),
  },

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

  // ---------------------------------------------------------------- employee portal
  // The employee portal on its own subdomain (https://employee.dovehealthservices.com):
  // sign-in, dashboard and QR forms at "/", employee surveys at "/survey". Google sign-in
  // only. Off until every required value below is set (see employeePortalProblems).
  employee: {
    // Origin of the employee portal (https://employee.dovehealthservices.com). The OAuth
    // redirect URI, the post-sign-in page and the only browser origin allowed to make
    // state-changing employee requests are derived from it.
    portalUrl: (env.EMPLOYEE_PORTAL_URL || "").replace(/\/+$/, ""),
    // Google OAuth 2.0 web client (Google Cloud console). The secret stays on the server.
    googleClientId: env.GOOGLE_OAUTH_CLIENT_ID || "",
    googleClientSecret: env.GOOGLE_OAUTH_CLIENT_SECRET || "",
    // Exact email domains that may sign in (comma-separated). No default: an organisation
    // confirms its own domain. Subdomains and lookalikes never match.
    allowedDomains: list(env.EMPLOYEE_ALLOWED_EMAIL_DOMAINS).map((d) => d.toLowerCase()),
    // Also require Google's hosted-domain ("hd") claim, i.e. an account managed by the
    // organisation's Google Workspace, not a personal Google account using that address.
    requireWorkspace: bool(env.EMPLOYEE_REQUIRE_GOOGLE_WORKSPACE, true),
    // Employees stay signed in across browser restarts (persistent cookie) until the
    // session ends: after this many hours in total (default 30 days) ...
    sessionHours: int(env.EMPLOYEE_SESSION_HOURS, 720),
    // ... or this many minutes without any use (default 7 days), or on sign-out.
    sessionIdleMinutes: int(env.EMPLOYEE_SESSION_IDLE_MINUTES, 10080),
    // Cool-down periods end at midnight in this time zone (submitted on the 11th with a
    // 15-day cool-down → open again from the start of the 26th).
    timeZone: env.EMPLOYEE_TIME_ZONE || "America/New_York",
    // Automated tests only: a local stand-in for Google's token and key endpoints
    // (read when used, so a test can start its stand-in first).
    get testGoogleBase() {
      return env.NODE_ENV === "test" ? (env.GOOGLE_OAUTH_TEST_BASE || "").replace(/\/+$/, "") : "";
    },
  },
};

const DOMAIN_RE = /^(?=.{1,253}$)(?!-)[a-z0-9-]{1,63}(?<!-)(\.(?!-)[a-z0-9-]{1,63}(?<!-))+$/;

// Why the employee portal is off (empty list = ready). Unlike validateConfig, these
// never stop the rest of the survey API from starting: the portal is optional.
export function employeePortalProblems() {
  const e = config.employee;
  const problems = [];
  if (!e.portalUrl) problems.push("EMPLOYEE_PORTAL_URL is not set.");
  else {
    try {
      const u = new URL(e.portalUrl);
      if (u.pathname !== "/" || u.search || u.hash) problems.push("EMPLOYEE_PORTAL_URL must be an origin only, e.g. https://employee.dovehealthservices.com.");
      if (isProduction && u.protocol !== "https:") problems.push("EMPLOYEE_PORTAL_URL must use https in production.");
    } catch {
      problems.push("EMPLOYEE_PORTAL_URL is not a valid URL.");
    }
  }
  if (!e.googleClientId) problems.push("GOOGLE_OAUTH_CLIENT_ID is not set.");
  if (!e.googleClientSecret) problems.push("GOOGLE_OAUTH_CLIENT_SECRET is not set.");
  if (!e.allowedDomains.length) problems.push("EMPLOYEE_ALLOWED_EMAIL_DOMAINS is not set.");
  if (!(e.sessionHours > 0) || !(e.sessionIdleMinutes > 0)) problems.push("EMPLOYEE_SESSION_HOURS and EMPLOYEE_SESSION_IDLE_MINUTES must be positive numbers.");
  for (const d of e.allowedDomains) {
    if (!DOMAIN_RE.test(d)) problems.push(`EMPLOYEE_ALLOWED_EMAIL_DOMAINS: "${d}" is not a plain domain name (no @, wildcards or spaces).`);
  }
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: e.timeZone });
  } catch {
    problems.push(`EMPLOYEE_TIME_ZONE "${e.timeZone}" is not a valid IANA time zone.`);
  }
  return problems;
}

// Where employees take a survey (linked from invitation emails and the admin pages).
export const employeeSurveyUrl = () => (config.employee.portalUrl ? `${config.employee.portalUrl}/survey` : "");

export const employeePortalOrigin = () => {
  try {
    return new URL(config.employee.portalUrl).origin;
  } catch {
    return "";
  }
};

// "__Host-" cookies must be Secure, Path=/ and have no Domain, so no other
// subdomain can set or overwrite them.
export const SESSION_COOKIE = config.cookieSecure ? "__Host-dove_admin_session" : "dove_admin_session";
// Employee portal cookies: a different name and JWT audience from the admin session, so
// neither can ever be used as the other. Host-only on the employee subdomain.
export const EMPLOYEE_SESSION_COOKIE = config.cookieSecure ? "__Host-dove_employee_session" : "dove_employee_session";
export const EMPLOYEE_OAUTH_COOKIE = config.cookieSecure ? "__Host-dove_employee_oauth" : "dove_employee_oauth";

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
  if (!["log", "memory", "resend"].includes(config.appointments.emailTransport)) {
    problems.push("APPOINTMENT_EMAIL_TRANSPORT must be one of: log, memory, resend.");
  }
  if (config.appointments.emailTransport === "resend" && !config.resendApiKey) {
    problems.push("RESEND_API_KEY is required when APPOINTMENT_EMAIL_TRANSPORT=resend.");
  }
  if (!["log", "memory", "resend"].includes(config.emailTransport)) {
    problems.push("SURVEY_EMAIL_TRANSPORT must be one of: log, memory, resend.");
  }
  if (config.emailTransport === "resend" && !config.resendApiKey) {
    problems.push("RESEND_API_KEY is required when SURVEY_EMAIL_TRANSPORT=resend.");
  }
  if (!["log", "memory", "resend"].includes(config.adminAccounts.emailTransport)) {
    problems.push("ADMIN_INVITE_EMAIL_TRANSPORT must be one of: log, memory, resend.");
  }
  if (config.adminAccounts.emailTransport === "resend" && !config.resendApiKey) {
    problems.push("RESEND_API_KEY is required when ADMIN_INVITE_EMAIL_TRANSPORT=resend.");
  }
  if (config.adminAccounts.loginUrl && config.isProduction && !config.adminAccounts.loginUrl.startsWith("https://")) {
    problems.push("ADMIN_PANEL_LOGIN_URL must be an https:// URL in production.");
  }
  if (config.isProduction && !config.publicUrl.startsWith("https://")) {
    problems.push("SURVEY_PUBLIC_URL must be an https:// URL in production.");
  }
  if (config.isProduction && !/^https:\/\/[^/]+\/survey$/.test(config.publicUrl)) {
    problems.push("SURVEY_PUBLIC_URL must be the main website's domain followed by /survey (e.g. https://dovehealthservices.com/survey).");
  }
  return problems;
}

// Can the Admin Panel email people? (Invitations with temporary passwords, Super Admin password
// resets and "Forgot password" links all go through config.adminAccounts.) Not a startup error:
// the rest of the portal works without it, and failures are safe (no account is activated
// without its email, an existing password is kept). Logged at start-up and shown to the Super
// Admin in Admin & Managers. Names settings only, never their values.
export function adminEmailReadiness() {
  const { emailTransport: transport, emailFrom } = config.adminAccounts;
  const problems = [];
  if (transport === "log") {
    problems.push("Email delivery is off on this server (log mode): invitations, temporary passwords and password-reset emails are not sent. In production, setting RESEND_API_KEY turns on delivery through Resend (or set ADMIN_INVITE_EMAIL_TRANSPORT=resend).");
  }
  if (transport === "resend") {
    if (!config.resendApiKey) problems.push("RESEND_API_KEY is not set, so Resend can't send anything.");
    // A pasted key with quotes, spaces or a line break, or something that isn't a Resend key.
    else if (!config.resendApiKey.startsWith("re_") || /[\s"'`]/.test(config.resendApiKey)) {
      problems.push("RESEND_API_KEY doesn't look like a Resend API key: it should start with re_ and contain no spaces, quotes or line breaks. Paste the key again without them.");
    }
    if (!process.env.EMAIL_FROM || /@resend\.dev\s*>?\s*$/i.test(emailFrom)) {
      problems.push("EMAIL_FROM is not set to an address on your verified Resend domain. Resend's test sender (onboarding@resend.dev) only delivers to the Resend account owner, so staff wouldn't receive their emails.");
    }
  }
  return { transport, ready: problems.length === 0, problems };
}
