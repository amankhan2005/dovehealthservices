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

# Dashboard sign-in: after the API has started once, create the Super Admin in MongoDB (once).
# It takes MONGO_URI from backend/.env like the API (a MONGO_URI already set in the environment
# wins) and asks for the email and a temporary password at its prompts. Check the database it
# shows before you type its name. Sign in within 24 hours and choose your own password.
npm run seed:super-admin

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
| `survey_admin_users` | Admin Panel accounts: bcrypt (cost 12) password hash, role (`super_admin`/`admin`/`manager`), status, linked employee, temporary-password expiry, invitation state, lockout counters, 2FA (encrypted) |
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

## 4. Admin accounts and roles (MongoDB)

Every Admin Panel user has their own account in MongoDB (`survey_admin_users`) and signs in with
their own email and password. Passwords are stored only as bcrypt hashes (cost 12, over a SHA-256
pre-hash so long passphrases aren't truncated); they are never returned by the API, logged, or
kept in the browser. Sessions are HttpOnly, Secure, SameSite=Strict `__Host-` cookies with a
server-side record; state-changing requests need the per-session CSRF token and an allowed origin.

### Roles (enforced on the server for every endpoint — `lib/permissions.js`)

| Role | Access |
|---|---|
| **Super Admin** | Everything, plus **Admin & Manager Management** (create, promote, change role, disable/reactivate, reset passwords) and the audit log. |
| **Admin** | The whole business Admin Panel: dashboard, analytics, appointments and enquiries including Spam, Trash, permanent deletion and confirmation-email retries, surveys, questions, recipients, campaigns, employee portal, exports. No account management, no audit log. |
| **Manager** | Appointments and enquiries only: view them (with the customer details needed to follow up), change status, see confirmation-email status. Spam and Trash items don't exist for a Manager (404 even by id); no deletion, email retries, dashboard, analytics, settings or any other section. |

Hiding a menu item is never the only protection: a Manager calling any other endpoint directly
gets `403` (or `404` for Spam/Trash records). Retired roles (`hr_admin`, `viewer`) get nothing.

### First Super Admin (one-time seed script; no environment variables)

The Super Admin is created **once, directly in MongoDB**, with an interactive script. The Admin
Panel reads no credential from the environment: `ADMIN_EMAIL` is only the website's notification
inbox, and `ADMIN_USER` / `ADMIN_PASS` belong only to the website content tool (`x-admin-user` /
`x-admin-pass`). The Admin Panel never signs anyone in with them, never copies them, and refuses
`ADMIN_PASS` as a Super Admin password (seed script, password change, reset link, CLI).

```bash
npm run seed:super-admin          # from backend/ — MONGO_URI from the environment (Render), else backend/.env
```

Run it after the API on this version has started once against the database (its start-up builds
the indexes; the script refuses to run without them). In an interactive terminal only — the
email, name and password are typed at its prompts, never passed in arguments, pipes, files or
environment variables, so they don't end up in shell history or the service's settings:

1. It shows the target database (hosts and name — never credentials or the connection string) and
   asks you to type the database name to continue.
2. If the previous (ENV-based) version's Super Admin record is in the database, it says so. That
   record is **never reused or upgraded**, and its email is refused: the new Super Admin is always a
   separate, new account (no 2FA, history or id carried over). Delete the old record with
   `npm run survey:remove-old-super-admin` (below).
3. It asks for the Super Admin's email and name, then a **temporary** password twice, hidden. The
   password must pass the rules below and must not be `ADMIN_PASS`; three tries.
4. It shows the email and database and asks you to type `yes`.

It stores only the password's bcrypt hash, the role `super_admin` (permissions come from the role)
and a 24-hour expiry. The temporary password signs in only to choose a new password (every other
API returns `PASSWORD_CHANGE_REQUIRED`; 2FA, if already set up, is still required). The script
prints no password, hash or connection string, and records `auth.super_admin_seeded` in the audit
log.

- **Idempotent:** if a Super Admin already exists, the script changes nothing — not its password,
  two-factor set-up or history — whatever email is typed, and stops before asking for anything.
  The unique `bootstrapKey` and email indexes make a second Super Admin impossible, even with two
  runs at the same moment. An Admin's or Manager's email is refused.
- **Start-up creates nothing.** If there is no Super Admin, the log says
  `No Super Admin account exists yet … npm run seed:super-admin`. If the Super Admin's password is
  the website tool's `ADMIN_PASS` (it can only get there if `ADMIN_PASS` is later changed to it),
  start-up switches it off and ends its sessions; if the account has no usable password (after a
  rollback), the log names the break-glass command.
- **Temporary password expired unused, or lost:** the seed script won't touch an existing Super
  Admin; use `npm run survey:reset-admin-password -- --email <Super Admin email>` (same prompts,
  keeps 2FA and history).
- Records from earlier versions (other emails, retired roles, old seeded accounts) are left in
  place and can't sign in (only `authVersion: 2` accounts can). The previous version's Super Admin
  record is never turned into an Admin or Manager either.

### Deleting an old Super Admin record (fresh start)

```bash
npm run survey:remove-old-super-admin    # from backend/; same MONGO_URI rules as the seed script
```

Interactive terminal only. It lists every Super Admin record (masked email, previous version or
seed script, 2FA on/off, open sessions, unused reset links) — read-only — then asks for the
database name, the **full email** of the one record to delete, and `yes`. For that record only:

- its sessions end (kept, marked revoked: anyone signed in as it is signed out at once);
- its unused password-reset links and its sign-in throttle entries are deleted;
- the account record is deleted, with its password hash, encrypted two-factor secret and recovery
  codes — its authenticator-app entry never works again (remove it from the app).

Audit history (which names the account by id and email), records that refer to it
(`createdBy`/`updatedBy`), every other admin account and every other collection are kept; no
collection is dropped. It records `admin_user.super_admin_removed` (masked email, counts). It can
also delete a Super Admin made by the seed script (the seed script never replaces one); until the
next `npm run seed:super-admin`, nobody can sign in as Super Admin. Fresh start, in order: deploy →
`survey:remove-old-super-admin` → `seed:super-admin`.
- Super Admin accounts can't be disabled, demoted or reset from the dashboard (nor can you change
  your own account there), so the last Super Admin can't be removed by accident.

### Admin & Manager Management (Super Admin → Administration)

1. Search the employee list (staff who signed in to the employee portal with their company Google
   account — only `EMPLOYEE_ALLOWED_EMAIL_DOMAINS` addresses qualify; never a customer or public
   address) by name or company email.
2. **Promote to Admin / Manager** → confirm → enter your password. The account is linked to that
   employee and uses their company email as the login. One account per employee and per email.
3. A random temporary password (~114 bits) is emailed to them with the login email, the sign-in
   URL and instructions. It is stored only as a hash, after the email was accepted; it never
   appears in API responses, logs or the browser. It expires after **24 hours** if unused.
4. If the email can't be sent (provider error, or `log` transport), the account stays unusable
   and shows *Invitation not sent* with **Retry invitation**.
5. At first sign-in they must choose their own password before anything else works (every other
   API returns `PASSWORD_CHANGE_REQUIRED`). The temporary password then stops working, all
   sessions end and a new one starts; the account becomes **Active**.

Also: **Change to Admin / Manager** (ends their sessions so the new access applies at once),
**Disable / Reactivate** (disabling ends their sessions), **Reset password** (emails a new
temporary password; the old password stops working). Switching an employee off in *Employee
portal* also ends their admin access. Every change asks for your password and is audit-logged.

### Admin Panel emails in production (invitations, temporary passwords, reset links)

All three go through Resend with the website's settings, like appointment confirmations:

| Variable | Production value |
| --- | --- |
| `NODE_ENV` | `production` |
| `RESEND_API_KEY` | a Resend API key with *sending* access (with `NODE_ENV=production` this alone turns delivery on) |
| `EMAIL_FROM` | an address on a domain **verified in Resend**, e.g. `Dove Health <admin@dovehealthservices.com>`. Unset falls back to Resend's test sender `onboarding@resend.dev`, which only delivers to the Resend account owner — staff would get nothing. |
| `ADMIN_INVITE_EMAIL_TRANSPORT` | optional; leave unset (follows `APPOINTMENT_EMAIL_TRANSPORT`, else `resend` in production with a key). `log` turns Admin Panel emails off. |
| `ADMIN_PANEL_LOGIN_URL` | optional; the sign-in link in invitations, and the origin of reset links. Default `https://<main website>/admin/login` from `SURVEY_PUBLIC_URL`. Must be `https://`. |
| `SURVEY_PUBLIC_URL` | `https://dovehealthservices.com/survey` (already required) |

The API checks this at start-up (`[admin] Admin Panel emails can't be delivered yet: …`, names
only) and the Super Admin sees the same warning in *Admin & Managers*. It is not a start-up
error: the rest of the portal keeps working.

When delivery fails, nobody is left with an unusable account without a visible way out:

| Email | On failure |
| --- | --- |
| Invitation (new Admin / Manager) | No password is stored; the account stays *pending* and shows **Invitation not sent** with the provider's error and **Retry invitation**. |
| Temporary password (Super Admin → Reset password) | The current password keeps working; the Super Admin sees the error and can retry. |
| Invitation not used within 24 h | Shown as **Invitation expired** with **Resend invitation**. |
| Forgot password link | The link is deleted, the current password keeps working, the person sees the usual generic answer; recorded as `auth.password_reset_requested` / `email_failed` in the audit log. A Super Admin can use **Reset password**. |
| Super Admin's own password | No email involved: `npm run seed:super-admin` (first time) or the break-glass CLI. |

### Passwords

- **Change password:** every user, from the sidebar's account card → *Account & password*.
  Needs the current password; the new one must have 12–128 characters, three of
  lowercase/uppercase/digit/symbol, no common words, name or email, not the current password.
  All other sessions end.
- **Sign-in throttling** (`services/loginThrottle.js`, counts in MongoDB, keys are HMACs — no
  email or IP stored). Failed sign-ins are counted, each in a 15-minute window, per:
  - **IP + account** — 5 failures (`SURVEY_MAX_LOGIN_ATTEMPTS`) block that account from that
    network for 1 min, then 2, 4, 8, 15 (`SURVEY_LOCKOUT_MINUTES`) on each further lock;
  - **account, from any IP** — 20 failures (`SURVEY_LOGIN_ACCOUNT_LIMIT`) block it everywhere for
    5 min, doubling up to 60;
  - **IP, any account** — 50 failures (`SURVEY_LOGIN_IP_LIMIT`) block that network for 15 min,
    doubling up to 60 (password spraying).

  So one person's typos never block colleagues on the same office IP, and a guesser on another
  network blocks only themselves (failed guesses no longer sign the real user out). Unknown emails
  are counted exactly like real ones and every block gets the same `429` "Too many sign-in
  attempts…" answer, so nothing reveals whether an account exists. A correct password clears that
  IP + account count; a completed password reset, a new temporary password from a Super Admin or
  the CLI lifts every block on the account. Per-IP request limits remain as a flood backstop.
- Wrong 2FA codes, re-authentication passwords or current passwords (when changing it) — people
  who already passed a step — lock that account after 5 for 15 minutes and end its sessions; the
  re-authentication and password-change limits are counted per account, not per IP.
- **Forgot password (self-service):** *Forgot password?* on the sign-in page. The API gives the
  same answer for every email and does the work after answering (no account enumeration by
  content or timing). Active accounts get a single-use link valid for **15 minutes**
  (`/admin/reset-password#token=…` — the token is in the URL fragment, so it never reaches server
  logs). Only its SHA-256 hash is stored (`survey_admin_password_resets`, TTL-indexed); a newer
  link closes older ones; at most 3 links per account per hour, plus per-IP flood limits (30
  requests / 15 min; 60 failed link checks / 15 min — the 256-bit tokens can't be guessed).
  Resetting ends every session of the account; 2FA, if on, is still required at sign-in. Disabled
  and never-activated (invited) accounts get no link. In `log` email mode nothing is sent and the
  link is never printed.
- **Super Admin reset of someone else:** *Reset password* (emails a temporary password). If the
  **Super Admin** can't use the email link either, run in Render Shell: `npm run survey:reset-admin-password -- --email <their email>` (asks
  you to type the database name and a temporary password, hidden; it must be changed at sign-in).
- **Lost authenticator:** use a recovery code, or `npm run survey:reset-admin-2fa -- --email <email>`.

### Rollback

The change is additive: no record is deleted, except by `survey:remove-old-super-admin` when you
run it (`survey_admin_login_throttle` and `survey_admin_password_resets` are new collections that
the previous version ignores). To roll
back, redeploy the previous commit with `ADMIN_EMAIL` / `ADMIN_PASS` still set (they are unchanged
— the website uses them):

- The previous version signs the Super Admin in with `ADMIN_EMAIL` / `ADMIN_PASS` again (that's
  how it works — the credential overlap returns while rolled back) and refuses every other
  account: Admins and Managers can't sign in until you roll forward.
- If the previous version's Super Admin record was deleted, the previous version creates a new one
  for `ADMIN_EMAIL` at the first sign-in, **without** the old two-factor set-up.
- If the seeded Super Admin's email is `ADMIN_EMAIL`, the previous version overwrites its stored
  password hash with its placeholder. After rolling forward, start-up logs that the Super Admin
  has no usable password: run `npm run survey:reset-admin-password -- --email <Super Admin email>`
  in Render Shell (the account, 2FA and history are kept) and choose a new password at sign-in.
  Admin / Manager accounts, roles and passwords are untouched.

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
4. Create the first Super Admin once with `npm run seed:super-admin` in Render Shell (section 4),
   sign in, review questions and privacy wording. For a fresh start, first delete the old Super
   Admin record with `npm run survey:remove-old-super-admin` (section 4).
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
- **Routine:** disable Admin/Manager accounts when people leave (or switch them off in Employee
  portal); review the audit log for `admin_user.*` changes and
  `contact.revealed` and `export.responses` with `includeContacts`; watch campaign history for
  bounces; keep dependencies patched (`npm audit`).
- **Key rotation:** `SURVEY_JWT_SECRET` can be rotated at any time (signs everyone out). Rotating
  the encryption key requires re-encrypting stored values; not automated.

## 9. Security measures (summary)

Bcrypt password hashing; DB-backed revocable sessions with idle + absolute expiry; account
lockout; Super Admin / Admin / Manager roles checked on every admin endpoint (retired roles refused);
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

Auth (`/api/survey/auth`): `POST /login` · `POST /login/2fa` · `POST /logout` · `GET /me` ·
`POST /change-password` (`currentPassword`, `newPassword`, `confirmPassword`) · `POST /forgot-password` (`email`) ·
`POST /reset-password/check` (`token`) · `POST /reset-password` (`token`, `newPassword`, `confirmPassword`) · `POST /reauth` · `POST /2fa/{setup,enable,disable}`

Admin (`/api/survey/admin`, session cookie + CSRF header; permission in brackets):
`GET /system` [system:read] · `GET /overview` [analytics:read] ·
`GET /appointments`, `GET /appointments/:id` [appointments:read; `view=spam` needs appointments:spam, `view=trash` appointments:trash] · `PATCH /appointments/:id/status` [appointments:manage] ·
`POST /appointments/:id/{spam,not-spam}` [appointments:spam] · `DELETE /appointments/:id`, `POST /appointments/:id/restore`, `DELETE /appointments/:id/permanent` [appointments:trash] · `POST /appointments/:id/confirmation-email` [appointments:email] ·
`GET /accounts`, `GET /accounts/employees`, `POST /accounts`, `PATCH /accounts/:id/role`, `POST /accounts/:id/{disable,enable,temporary-password}` [admin_users:manage; changes need step-up] ·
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
