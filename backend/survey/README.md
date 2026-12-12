# Dove Health — Employee & Client Feedback Survey Portal

Implementation of *Dove_Health_Feedback_Portal_Proposal_Enhanced.pdf*.

| Part | Where | Deploys to |
|---|---|---|
| Survey website + Super Admin dashboard (React 19, Tailwind 4, Vite) | `frontend/src/portal/` (page `frontend/portal.html`), part of the main website's Vite project | The main website's domain: `/survey/*` (public) and `/admin/*` (dashboard), built into the main Netlify site (`frontend/netlify.toml`) |
| Survey API, scheduler, email (Express, MongoDB) | `backend/survey/`, mounted at `/api/survey` by the existing `backend/` server | The existing API host |

The existing website (`frontend/`) and its API routes are unchanged. The survey API returns
`503 not configured` until its secrets are set, so deploying this backend without them cannot
break the main site.

---

## 1. Local setup

Requirements: Node 20+ (22 recommended), MongoDB 6+ (local `mongod`, or Atlas). Tests download a
MongoDB binary on first run (`mongodb-memory-server-core`); production installs never do.

```bash
# API
cd backend
npm install
cp .env.example .env               # then fill in the values below
npm run survey:gen-secrets         # prints SURVEY_JWT_SECRET / SURVEY_DATA_ENCRYPTION_KEY / SURVEY_DATA_HASH_KEY
npm run dev                        # http://localhost:10000

# Dashboard sign-in: set ADMIN_EMAIL and ADMIN_PASS (12+ characters) in .env — no account to create.

# Optional, development only: sample data so the dashboard has something to show.
# Refuses to run in production or against a non-local database.
npm run survey:seed-demo

# Website + survey portal + dashboard (one Vite project)
cd ../frontend
npm install
npm run dev                        # website at /, survey at /survey, dashboard at /admin
                                   # (/api/survey is proxied to the API on :10000)
```

On first start the API creates the two survey definitions and the default questions from the
proposal (sections 3–4). Edit them in **Dashboard → Questions**.

## 2. Environment variables (backend)

All are listed in `backend/.env.example`. Secrets must come from the environment, never source.

| Variable | Required | Purpose |
|---|---|---|
| `MONGO_URI` | yes | MongoDB connection string |
| `SURVEY_PUBLIC_URL` | yes | Main website domain + `/survey`, used in invitation links and allowed by CORS (e.g. `https://dovehealthservices.com/survey`) |
| `SURVEY_JWT_SECRET` | yes | Signs admin session tokens (≥32 chars) |
| `SURVEY_DATA_ENCRYPTION_KEY` | yes | AES-256-GCM key for contact details. **Back it up separately from the database.** Losing it makes stored emails/phones unreadable |
| `SURVEY_DATA_HASH_KEY` | yes | Keyed hash used to search/de-duplicate emails without decrypting |
| `SURVEY_EMAIL_TRANSPORT` | — | `log` (default: nothing is sent) or `resend` |
| `RESEND_API_KEY`, `SURVEY_EMAIL_FROM`, `SURVEY_EMAIL_REPLY_TO` | for `resend` | Email provider credentials and sender (sender domain must be verified in Resend) |
| `RESEND_WEBHOOK_SECRET` | recommended | Verifies delivery-status webhooks |
| `SURVEY_PORTAL_ORIGINS` | — | Extra CORS origins, e.g. `https://www.<domain>` if the site is also served on `www` (the origin of `SURVEY_PUBLIC_URL` is allowed automatically) |
| `SURVEY_SCHEDULER_ENABLED` | — | `true` (default) runs the scheduler inside the web process |
| `SURVEY_SESSION_HOURS` / `SURVEY_SESSION_IDLE_MINUTES` | — | Absolute (8 h) and idle (30 min) session limits |
| `SURVEY_REAUTH_MINUTES` | — | How long a one-time password confirmation stays usable (2 min) |
| `SURVEY_REQUIRE_2FA` | — | `true` makes two-factor sign-in mandatory for every Super Admin (default `false`) |
| `SURVEY_PROXY_SECRET` | production | Shared secret of the website's signed proxy (`/api/survey/*` → Render). Same value in Netlify and Render; sign-in/dashboard then only work through the proxy |
| `SURVEY_RESPONSE_RETENTION_DAYS` / `SURVEY_AUDIT_RETENTION_DAYS` | — | Automatic deletion after N days; `0` keeps data (default) |
| `SURVEY_INVITATION_TTL_DAYS` | — | How long an invitation link works (30) |
| `SURVEY_TIMEZONE` | — | Timezone for daily trend buckets (America/New_York) |

Frontend (`frontend/.env`): `VITE_API_URL` — the API base URL used by the main website. The portal
calls `/api/survey` on its own origin (Netlify proxy in production, Vite dev proxy locally).

## 3. Database

MongoDB collections (all prefixed `survey_`, separate from the website's collections):

| Collection | Contents |
|---|---|
| `survey_admin_users` | Dashboard accounts: bcrypt (12 rounds) password hash, role, contact-access flag, lockout counters |
| `survey_admin_sessions` | One record per sign-in; revocable; TTL index removes expired sessions |
| `survey_definitions` | One per audience (`employee`, `client`): title, intro, privacy notice, sensitive-concerns text, scale labels, open/invitation-only |
| `survey_questions` | Questions with type (`rating`, `single_choice`, `multi_choice`, `text`), options, required/enabled, order, **version** |
| `survey_responses` | Answers **with a snapshot of each question's wording/version**, comment, name, encrypted + masked email, average rating, invitation link |
| `survey_recipients` | Recipient lists per audience: encrypted + masked email/phone, groups (tags), active flag |
| `survey_campaigns` | Audience, subject/message, recurring interval (15 days), status, next run, current cycle, lease lock |
| `survey_campaign_runs` | Campaign history — one row per scheduled/manual send |
| `survey_invitations` | One per recipient per cycle: hashed token, send status, attempts, delivery status, opened/completed |
| `survey_audit_logs` | Sign-ins, contact reveals, exports, all configuration changes (no contact values) |

Indexes are created automatically by Mongoose at startup. Key integrity guarantees:
unique `(campaign, cycle, recipient)` on invitations; unique `(campaign, cycle)` for scheduled
runs; unique `invitation` on responses (one response per invitation link); unique
`(audience, emailHash)` on recipients.

Editing a question increments its version; responses keep the wording they were answered with.
Questions with answers can't change type and are archived rather than deleted.

## 4. Admin accounts (one role: Super Admin)

The dashboard at `/admin` has exactly one role, **Super Admin**, with full access: all employee
and client responses, full names and emails, analytics and reports, CSV/Excel exports, questions,
survey and invitation settings, campaigns and the audit log.

Emails are masked in lists by default (`abc***@gmail.com` / `+1 (***) ***-1234`). Revealing a full
email (a short reason is required) and exporting with full contacts are recorded in the audit log.

**Sign-in credentials come only from the server environment:**

| Variable | Used for |
|---|---|
| `ADMIN_EMAIL` | The Super Admin's sign-in email (case and spaces are ignored). Also the inbox for the main website's contact, enquiry and appointment notifications. |
| `ADMIN_PASS` | The Super Admin's password, at least 12 characters. Also the website content tool's `x-admin-pass`. |

- Nothing is seeded or created by hand. At the first sign-in the API creates a password-free
  profile for `ADMIN_EMAIL` in MongoDB (it holds lockout, two-factor and audit references — never
  the password or a hash of it).
- If either variable is missing, or `ADMIN_PASS` is shorter than 12 characters, sign-in returns
  `503` and the server log says which variable to fix (never its value).
- Changing `ADMIN_PASS` or `ADMIN_EMAIL` and redeploying ends every signed-in session.
- 5 failed sign-ins (password or 2FA code) lock sign-in for 15 minutes; sign-in is also rate
  limited per IP.
- Database accounts from earlier versions (other emails, `hr_admin`/`viewer` roles) are left in
  place (nothing is deleted) but can't sign in.
- Lost authenticator: use a recovery code, or run `npm run survey:reset-admin-2fa` in Render Shell
  (asks you to type the database name; turns two-factor sign-in off for `ADMIN_EMAIL` and ends its
  sessions).

## 4b. Survey management (dashboard → Surveys)

- **Public links:** `https://<domain>/survey/employee` and `/survey/client`. Anyone with the link can
  respond — no account, invitation or email list. Each survey can be switched **Active/Inactive**;
  an inactive survey's page says it isn't open and submissions are refused.
- **Duplicate/abuse protection without accounts:** one response per email address per survey per
  `SURVEY_RESUBMIT_HOURS` (24), per-IP rate limits, a honeypot field, and single-use invitation links.
- **Send survey link:** emails the public link to one address (optional). The same address isn't
  sent the same survey again within `SURVEY_LINK_RESEND_HOURS` (24); unsubscribed/bounced addresses
  are refused. Each send is listed in *Delivery history* (masked) with its status and error, and
  with the responses later submitted from that address (viewing them and revealing the address
  are audit-logged; revealing needs the password).
- **Automatic emails:** per survey, on/off and "every N days". Each is one recurring campaign run
  by the scheduler (one email per recipient per cycle, retries, idempotent sends). Recipients are
  that survey's list on the **Recipients** page — the only contact source (added by hand or CSV
  import). Turning on sends the first emails at the next scheduler tick, then every N days.
- **Unsubscribe:** every survey email has an unsubscribe link (`/survey/unsubscribe`, signed token,
  confirmed with a button). Bounced/complained addresses (Resend webhook) are suppressed for all
  surveys. Suppressed addresses are skipped by automatic emails and refused by "Send survey link".
- **Log mode:** with `SURVEY_EMAIL_TRANSPORT=log` nothing is sent; sends are recorded as
  **Not sent** and the dashboard shows a banner.

## 4c. Appointment enquiries (dashboard → Appointments)

- **Sources:** the website's Book an Appointment page (`POST /api/appointment`) and the home-page
  "Request an appointment" form (`POST /api/enquiry`). Both are validated on the server (same rules
  as the forms) and saved in the `appointments` collection with `source` = `book_appointment` /
  `website_enquiry`. Invalid requests are rejected with `400 VALIDATION_FAILED` and per-field
  `errors`; nothing is saved or emailed. Status, timestamps and email fields can't be set by the
  client. A client-generated `idempotencyKey` and a 10-minute duplicate check stop double submits.
- **Dates:** "Received" is the server's `createdAt` (an instant, shown in `SURVEY_TIMEZONE`, ET by
  default). "Requested appointment" is the calendar date (`YYYY-MM-DD`) plus an optional
  morning/afternoon/evening preference the client chose. It's never converted through UTC.
  The *Received from/to* filters use midnight in the same time zone.
- **Customer confirmation email:** sent after the enquiry is saved (branded; says the team will
  review the request and get in touch; doesn't confirm an appointment). Its status (`pending`,
  `sending`, `sent`, `failed`, `skipped` in log mode) and attempts are stored on the enquiry and
  shown in the dashboard. *Retry email* resends without creating a new enquiry; the scheduler retries
  `pending` sends up to 3 attempts. A failed email never removes the enquiry. Transport:
  `APPOINTMENT_EMAIL_TRANSPORT` (optional, see `.env.example`); sender `EMAIL_FROM`.
- **Trash:** *Move to Trash* is a soft delete (all data kept). Trashed enquiries are hidden from
  the active list, counts and the dashboard. They're deleted permanently **7 days after the
  deletion time** (`purgeAt`) by a MongoDB TTL index plus an hourly server sweep, which also runs
  at start-up and in `npm run survey:tick`. *Restore* clears `purgeAt`; deleting again starts a new
  7 days. *Delete permanently* (Trash only) asks twice and needs the admin's password.
- **Spam protection (server-side, `services/spamGuard.js`):** both forms fetch
  `GET /api/appointment/form-token` (a security question + a signed, single-use token; key derived
  from `SURVEY_DATA_HASH_KEY`, no new secret) and send a hidden honeypot field. The server scores each
  valid submission from several signals: honeypot filled, wrong answer, forged/expired/reused token,
  sent < 3 s after the form loaded, random-character message, same email with a different name and
  phone within 10 minutes, bursts from one network or of random-text messages, repeat of a known spam
  message (a missing token alone is a weak signal, so cached pages aren't blocked). Score ≥ 4 →
  **Spam**; 2–3.9 → **Needs review** (stays in Active, flagged); below 2 → normal. No single signal
  reaches 4. Nothing is discarded: every valid submission is saved and answered the same way. Spam
  and "needs review" get no confirmation email (status `held`); spam doesn't notify the team either.
- **Spam section:** dashboard → Appointment Enquiries → *Spam* (separate from Active, Trash and all
  counts). Shows why each enquiry was flagged and whether automatically or by an admin. *Mark as
  spam* / *Not spam* are audit-logged; *Not spam* returns it to Active unchanged and sends a held
  confirmation email once. Spam is never deleted automatically; *Move to Trash* applies the usual
  7 days, and restoring from Trash returns it to Spam.
- **Older home-page enquiries** saved in the `enquiries` collection before this change are copied in
  and classified (originals untouched, idempotent, original received times kept):
  `npm run appointments:import-enquiries` (dry run) then `-- --apply`. Bookings saved before spam
  protection can be classified the same way: `-- --bookings` (dry run) then `-- --bookings --apply`.
  Deploy the new backend first (it creates the indexes), then run the import.

## 5. Email provider (Resend)

Resend was already integrated in this codebase, so it is used here as well. SendGrid is not wired.

1. **Compliance first.** Invitations contain the recipient's name and email and, for clients, imply a
   relationship with a mental-health provider. Confirm with Dove Health's compliance lead whether a
   BAA with the email vendor is needed before enabling real delivery (proposal §8).
2. In Resend: verify the sending domain (e.g. `dovehealthservices.com`), create an API key with
   *sending access* only.
3. Set `RESEND_API_KEY`, `SURVEY_EMAIL_FROM` (on the verified domain) and
   `SURVEY_EMAIL_TRANSPORT=resend`. Restart.
4. Delivery status: Resend → Webhooks → add `https://<api-host>/api/survey/webhooks/resend` with
   events `email.delivered`, `email.bounced`, `email.complained`, `email.delivery_delayed`;
   put the signing secret in `RESEND_WEBHOOK_SECRET`.

While the transport is `log`, campaigns run normally (rounds, invitations, links, completion
tracking) but nothing leaves the server; the dashboard shows a banner saying so. In development
the invitation link is printed to the server log so the flow can be tested.

## 6. Campaigns and the 15-day schedule

- **Create** a campaign (employee or client; everyone, groups, or selected people). Nothing is sent.
- **Start schedule** (recurring): first round now (or at a chosen time), then every `intervalDays`
  (default 15). **Send now**: sends within the current round to anyone not yet invited in it, or
  optionally starts a new round.
- **Pause** stops new rounds and holds queued emails; **Resume** releases them and runs a round
  immediately if one came due while paused. **Archive** stops everything and cancels queued emails.
- **Campaign history** shows each round's sent / failed / delivered / opened / completed counts and
  per-recipient status. Failed sends can be retried.

How it works (`services/campaigns.js`, `services/scheduler.js`):

- All schedule state lives in MongoDB (`nextRunAt`, invitation status). Nothing depends on a
  browser or in-memory timer, so restarts lose nothing: the first tick after boot picks up due
  rounds and any unsent or interrupted emails. If the server was down for several cycles, **one**
  round is sent, not a backlog.
- The scheduler ticks every 60 s. Work is claimed with atomic lease locks; duplicate sends are
  blocked by the unique indexes above; each email carries the invitation id as a Resend
  idempotency key, so a crash mid-send can't produce a second email.
- Failed sends retry with backoff (1 min, 5 min, 30 min, 2 h, 6 h) up to 5 attempts; permanent
  errors (invalid address, etc.) fail immediately and are shown in history.
- Invitation links contain a random 256-bit token. Only its SHA-256 hash is used for lookup; the
  token is stored encrypted so retries can rebuild the link. Links expire after 30 days and can be
  used for one response.

**Hosting — the scheduler needs something that runs.** Pick one:

| Hosting situation | Do this |
|---|---|
| Always-on web service (paid instance, VM, container) | Nothing extra: the in-process scheduler (default) runs every 60 s |
| Several web instances | Fine as-is (work is lock-protected), or set `SURVEY_SCHEDULER_ENABLED=false` and run one `npm run survey:worker` |
| Web service that **sleeps when idle** (e.g. Render free tier) | Add a cron job that runs `npm run survey:tick` every 5–15 min (Render Cron Job, Heroku Scheduler, system cron). Each run performs one scheduler pass and exits |

Without one of these, recurring rounds and email retries only happen while the API happens to be
awake. All options can be combined safely.

**Dove's API runs on a Render web service that sleeps when idle** (observed: ~22 s cold start), so
production needs the cron job. Exact Render Cron Job settings, a Linux `crontab` line and
verification steps are in [`../SECURITY.md` §4](../SECURITY.md#4-survey-scheduler-on-render-cron).
Every run is recorded (`survey_scheduler_status`), and the dashboard shows a red banner if no
scheduler run has completed in 30 minutes.

## 7. Production deployment

**API (existing backend host)**
1. Set the environment variables in section 2 (use `survey:gen-secrets` once; store the keys in
   the host's secret manager and in a separate secure backup).
2. Build/start command unchanged: `npm install && npm start`. Node 20+.
3. Use MongoDB Atlas (or equivalent) with encryption at rest, TLS, IP access list, a
   least-privilege database user with a long random password, and continuous backups (section 8).
   **Use a standard `mongodb://host1,host2,host3/...?tls=true&replicaSet=...` connection string,
   not `mongodb+srv://`** — the bundled MongoDB driver (6.x, via Mongoose 8) is affected by
   advisory GHSA-qmhq-mh7j-xr7c, which only applies to SRV lookups. Atlas shows the standard
   string under *Connect → Drivers* by choosing an older driver version. Never set `timeoutMS`
   in the connection string (advisory GHSA-77w5-j825-v4qm).
4. Create the first super admin (section 4), sign in, review questions and privacy wording.
5. Health check: `GET /api/survey/public/health`.

**Website (`frontend/`, survey portal in `frontend/src/portal/`)** — one Vite project, one Netlify
site, one domain:
1. `npm run build` builds two pages: `index.html` (main website) and `portal.html` (survey portal
   and dashboard). `frontend/netlify.toml` serves `portal.html` for `/survey`, `/survey/*`, `/admin`
   and `/admin/*`; every other path is the main website, as before. Each page loads only its own
   code and CSS. Netlify site settings: base directory `frontend`, publish `frontend/dist`.
2. The portal calls `/api/survey` on the website's own domain; a signed Netlify proxy rule
   forwards it to Render (no separate API domain, no DNS). Set `SURVEY_PROXY_SECRET` to the same
   value in Netlify and Render. `VITE_API_URL` is only used by the main website.
3. The portal's `Content-Security-Policy` allows `connect-src 'self'` only (`frontend/netlify.toml`).
4. Set `SURVEY_PUBLIC_URL=https://<main domain>/survey` on the API (and the cron job).

## 8. Backup, retention and maintenance

- **Backups:** enable Atlas continuous backup / point-in-time restore (or nightly `mongodump`
  stored encrypted off-site). Test a restore at least quarterly. Back up
  `SURVEY_DATA_ENCRYPTION_KEY` and `SURVEY_DATA_HASH_KEY` separately from database backups.
- **Retention:** agree periods in the compliance review, then set
  `SURVEY_RESPONSE_RETENTION_DAYS` / `SURVEY_AUDIT_RETENTION_DAYS`; the scheduler deletes older
  records hourly and logs the purge.
- **Data-deletion requests:** delete the recipient (Recipients → Delete) and their responses
  (super admin → response → Delete). Both actions are audited.
- **Routine:** rotate `ADMIN_PASS` when people with access change; review the audit log for
  `contact.revealed` and `export.responses` with `includeContacts`; watch campaign history for
  bounces; keep dependencies patched (`npm audit`).
- **Key rotation:** `SURVEY_JWT_SECRET` can be rotated at any time (signs everyone out). Rotating
  the encryption key requires re-encrypting stored values; not automated.

## 9. Security measures (summary)

Bcrypt password hashing; DB-backed revocable sessions with idle + absolute expiry; account
lockout; a single Super Admin role checked on every admin endpoint (retired roles refused);
AES-256-GCM field encryption for contact data; masking in lists, exports and audit logs;
zod validation and text sanitisation on all input; per-endpoint rate limits (submissions 60 per
15 min per IP — sized for staff sharing one office network, configurable — login 10 per 15 min);
invitation tokens redacted from access logs; honeypot on public forms; CSV formula-injection protection;
helmet headers, CORS allow-list, `no-store` caching; signed webhooks; audit log of security-relevant
actions; no IP addresses stored for respondents.

**Compliance note (proposal §8):** this portal is built with HIPAA-aligned safeguards but must
**not** be described as "HIPAA-certified" or "HIPAA-compliant". Compliance depends on the whole
environment — data collected, vendors and BAAs (hosting, MongoDB, email), policies, access control
and operating procedures — and a compliance review is required before launch.

## 10. API reference

Public (`/api/survey/public`): `GET /surveys/:type` · `GET /invitations/:token` ·
`POST /surveys/:type/responses` · `GET /health`

Auth (`/api/survey/auth`): `POST /login` · `POST /logout` · `GET /me` · `POST /change-password`

Admin (`/api/survey/admin`, bearer token; permission in brackets):
`GET /system` · `GET /overview` [analytics:read] ·
`GET /responses`, `GET /responses/:id` [responses:read] · `POST /responses/:id/reveal-contact` [contacts:reveal] · `DELETE /responses/:id` [responses:delete] ·
`GET /analytics/:type`, `GET /analytics/compare` [analytics:read] ·
`GET /exports/responses.csv|xlsx`, `GET /exports/analytics.xlsx` [reports:export; `includeContacts=true` needs contacts:reveal] ·
`GET/POST /questions`, `PUT /questions/:id`, `PATCH /questions/:id/status`, `POST /questions/reorder`, `DELETE /questions/:id` [questions:manage for writes] ·
`GET /surveys`, `PUT /surveys/:type` [surveys:manage] ·
`GET/POST /recipients`, `PUT/DELETE /recipients/:id`, `PATCH /recipients/:id/status`, `POST /recipients/import`, `POST /recipients/:id/reveal-contact` ·
`GET/POST /campaigns`, `GET/PUT /campaigns/:id`, `POST /campaigns/:id/{activate,pause,resume,send,archive}`, `POST /campaigns/preview-audience`, `POST /campaigns/preview-email`, `GET /campaigns/:id/runs/:runId/invitations`, `POST /campaigns/:id/runs/:runId/retry` ·
`GET /audit` [audit:read]

Webhook: `POST /api/survey/webhooks/resend` (Svix signature required).

## 11. Tests

```bash
cd backend && npm test          # unit + end-to-end API tests against an in-memory MongoDB
cd frontend && npm test         # website chat engine + portal CSV import parser
```

The backend suite covers submissions and validation, data separation, authentication, lockout and
roles, question versioning, analytics calculations, CSV/Excel exports, masking and contact reveal,
recipients and import, campaign scheduling (15-day cycles, pause/resume, duplicate prevention,
crash recovery, retries, missed cycles), invitation links and webhooks. Email uses an in-memory
transport in tests — nothing is sent.
