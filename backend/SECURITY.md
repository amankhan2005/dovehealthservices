# Dove Health API — security & operations notes

Covers the existing website API (`/api/*`) and the survey portal API (`/api/survey/*`) served by
this backend. Survey-specific setup is in [`survey/README.md`](survey/README.md).

Production API: `https://dovehealthservices.onrender.com` (Render web service; it sleeps when idle).

---

## 1. Website management endpoints (protected)

These endpoints now require the existing admin credentials, sent as headers:

```
x-admin-user: <ADMIN_USER>
x-admin-pass: <ADMIN_PASS>
```

| Endpoint | Purpose |
|---|---|
| `GET /api/contact`, `GET /api/contact/:id` | Read contact enquiries (personal data) |
| `PATCH /api/contact/:id/status`, `DELETE /api/contact/:id` | Manage enquiries |
| `POST /api/hero/upload`, `DELETE /api/hero/delete`, `PUT /api/hero/text` | Homepage hero content |
| `PUT /api/map` | Map address |
| `POST /api/settings/update` | Site settings / logo (credentials were checked before, but only after the upload was written to disk — now checked first) |
| `GET /api/dashboard/summary` | Already protected; unchanged |

Responses: `401` credentials missing · `403` wrong credentials · `429` after 20 failed attempts per
IP in 15 minutes · `503` if `ADMIN_USER`/`ADMIN_PASS` are not configured (fails closed).

Still public (used by the website): `GET /api/settings`, `GET /api/hero`, `GET /api/map`,
`POST /api/contact`, `POST /api/enquiry`, `POST /api/appointment`, `POST /api/request/create`,
`POST /api/career`.

**Any admin tool that calls the management endpoints must send the two headers above.** None of the
code in this repository calls them.

Other fixes in this area:
- `DELETE /api/hero/delete` accepted any path (`"../../server.js"` deleted files outside the hero
  folder). It now only accepts plain `hero_*` file names.
- `/uploads` used to serve the whole folder, including job-application résumés at guessable
  timestamp URLs. Only `/uploads/hero` and `/uploads/settings` (site images) are served now.
  Résumés are still saved and emailed to `RECEIVER_EMAIL` as before.
- Résumé PDFs are **committed to git** (`backend/uploads/*.pdf`, `backend/uploads/resumes/`).
  Remove them from the repository (and its history) and add `backend/uploads/*.pdf` and
  `backend/uploads/resumes/` to `.gitignore` — this needs the repository owner's decision.

## 1b. Employee portal (`employee.dovehealthservices.com`)

**History:** the shared employee password was first compared in the browser (public), then on the
server (`POST /api/employee/access`, `EMPLOYEE_PORTAL_PASSWORD`). Both are gone. The main website's
`/employee` page now forwards to the employee portal.

**Now — Google sign-in only** (details: `survey/EMPLOYEE_PORTAL.md`):
1. The portal shows one button, **Continue with Google**. No password is asked for or stored.
2. The API runs the OAuth authorization-code flow with PKCE, state and nonce, exchanges the code
   server to server, and verifies Google's ID token itself (signature, issuer, audience, expiry,
   nonce). Nothing the browser sends about the person's identity is used.
3. Access requires `email_verified`, an email whose domain **equals** `EMPLOYEE_ALLOWED_EMAIL_DOMAINS`
   (parsed, no suffix matching, ASCII only) and, by default, Google's Workspace `hd` claim.
4. The session is a persistent HttpOnly, Secure, SameSite=Strict, host-only cookie on the employee
   subdomain (`__Host-dove_employee_session`), validated on the server on every request (expiry, idle
   limit, revocation); new on every sign-in; revoked and cleared on sign-out. Completely separate
   from the Super Admin session. State-changing requests need the CSRF token and the portal's origin.
5. The staff forms list (`backend/config/employeeForms.js`, with QR codes) and the employee survey
   are returned only for a valid employee session. Responses are `Cache-Control: no-store`.
6. The employee survey has no public route or API (404).
7. **My Profile** (`/api/survey/employee/profile*`) works on the session's own account only; the URLs
   contain no id. The email and Google identity can't be edited. Photo uploads are checked on the
   server (JPEG, PNG or WebP by file content, up to 2 MB, metadata removed), stored in MongoDB
   GridFS (not on disk and not as base64), and served only to their owner, never cached.

Each person signs in with their own account, so access ends when their Workspace account is
suspended, or when a Super Admin switches them off (Dashboard → Employee portal). The form links
themselves are not secret once opened; whoever has a link can open it.

## 2. MongoDB driver

| Package | Version | Notes |
|---|---|---|
| `mongoose` | 8.24.x | Kept on 8. Mongoose 9 requires a separate, approved migration |
| `mongodb` (driver used by Mongoose) | **6.22.0** | Pinned via `overrides` in `package.json`; Mongoose 8 itself asks for `~6.20.0` |

Verify after any install: `npm ls mongodb` must show `mongodb@6.22.0 overridden` under `mongoose`,
and `npm test` includes a check that Mongoose loads driver ≥ 6.22.0.
(`mongodb@7.x` under `mongodb-memory-server-core` is a test-only dev dependency.)

**Advisories**

- **GHSA-77w5-j825-v4qm (high)** — replies leaked between requests after a `timeoutMS` timeout.
  Fixed by driver 6.22.0. This app never sets `timeoutMS`; keep it that way (no `timeoutMS` in
  `MONGO_URI` or code).
- **GHSA-qmhq-mh7j-xr7c (critical) — still present on every 6.x driver.** With a
  `mongodb+srv://` connection string, an attacker who can tamper with the server's DNS responses
  can redirect database traffic to their own host (TLS does not prevent it, because the
  certificate is validated against the redirected host). Only driver 7.8.0+ fixes it, which needs
  Mongoose 9.
  **Mitigation now: use a standard connection string, which performs no SRV lookup:**

  ```
  mongodb://<user>:<password>@<shard-00-00-host>:27017,<shard-00-01-host>:27017,<shard-00-02-host>:27017/<db>?tls=true&replicaSet=<replica-set-name>&authSource=admin&retryWrites=true&w=majority
  ```

  In Atlas: *Database → Connect → Drivers*, choose **Node.js, version 2.2.12 or later**; Atlas then
  shows the standard (non-SRV) string with the three host names and the replica-set name. Paste it
  into `MONGO_URI` on Render (and wherever `survey:tick` runs), redeploy, and confirm
  `GET /` and `GET /api/survey/public/health` return 200. If Atlas changes the cluster's hosts,
  update the string. Use a long random database password either way.

  **SRV mitigation checklist**
  1. Atlas → *Database → Connect → Drivers* → Node.js **2.2.12 or later** → copy the
     `mongodb://…` string (three `…-shard-00-0X…:27017` hosts, `replicaSet=`, `tls=true`).
  2. Render → API service → *Environment* → replace `MONGO_URI` (and in the cron job's
     environment / shared Environment Group). Do not paste it anywhere else.
  3. Redeploy. The start-up log must **not** show
     `⚠️ MONGO_URI uses mongodb+srv://` (the server prints this warning — never the URI — while an
     SRV string is in use).
  4. Check `GET /` and `GET /api/survey/public/health` return 200; trigger the cron job once.
  5. Long-term fix: Mongoose 9 with driver ≥ 7.8.0 (plan below).

**Mongoose 9 migration (not done — needs approval):** Node ≥ 20.19 on Render; Atlas on MongoDB
6+; upgrade on a branch; replace 8 uses of `{ new: true }` with `{ returnDocument: "after" }`;
re-verify the scheduler's `insertMany` duplicate handling; run `npm test` and the
old-vs-new regression comparison against a staging copy of the database. No schema hooks,
callbacks, update pipelines or `background` index options exist in this code.

## 3. Environment variables

`backend/.env` is git-ignored and has never been committed. The source of truth for production is
the **Render dashboard → service → Environment**, not a local file.

Required in production (website): `MONGO_URI`, `NODE_ENV=production`, `ADMIN_USER`, `ADMIN_PASS`,
`JWT_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_EMAIL`, `RECEIVER_EMAIL`.
Admin Panel: no variable. The first Super Admin is created once, directly in MongoDB, with
`npm run seed:super-admin` in Render Shell (interactive; nothing stored in the environment).
Optional (website): `PORT` (Render sets it), `BASE_URL`, `UPLOAD_DIR`, `DELETE_RESUME_AFTER_EMAIL`.

Required in production (survey): `SURVEY_JWT_SECRET`, `SURVEY_DATA_ENCRYPTION_KEY`,
`SURVEY_DATA_HASH_KEY` (generate once with `npm run survey:gen-secrets`; store in Render and in a
separate secure backup — losing the encryption key makes stored contact details unreadable),
`SURVEY_PUBLIC_URL=https://<main domain>/survey`. Everything else has safe defaults;
see `.env.example`.

## 4. Survey scheduler on Render (cron)

The web service sleeps when idle, so the in-process scheduler only runs while someone is using the
API. Run the scheduler from a **Render Cron Job** (a paid Render service type):

| Setting | Value |
|---|---|
| Type | Cron Job, same repository and branch as the API |
| Root directory | `backend` |
| Build command | `npm ci --omit=dev` |
| Command | `npm run survey:tick` |
| Schedule | `*/10 * * * *` (every 10 minutes, UTC) |
| Environment | Same variables as the web service — easiest via a shared **Environment Group** (`MONGO_URI`, `NODE_ENV`, all `SURVEY_*`, `RESEND_API_KEY`) |
| Region | Same as the web service |

If Atlas uses an IP access list, add the cron job's outbound IPs (Render → service → *Outbound*).

Each run performs one scheduler pass (up to ~500 emails), records a heartbeat in
`survey_scheduler_status` (`_id: "cron"`), and exits `0` on success or `1` on failure (Render marks
the run failed). A run is killed after `SURVEY_TICK_TIMEOUT_MS` (default 10 min). Runs can overlap
with each other and with the web server's scheduler without double-sending: campaigns and
invitations are claimed with database locks and protected by unique indexes.

Alternatives: make the web service always-on (a paid instance type that doesn't sleep) — the
in-process scheduler then runs every 60 s and the cron job becomes optional; or on a Linux server:

```cron
*/10 * * * * cd /srv/dove/backend && /usr/bin/flock -n /tmp/dove-survey-tick.lock /usr/bin/npm run --silent survey:tick >> /var/log/dove-survey-tick.log 2>&1
```

**Monitoring:** the dashboard shows a red banner when no scheduler has completed a run in 30
minutes. `GET /api/survey/admin/system` (signed in) returns the per-source heartbeat.

Verify after setting it up: trigger the cron job manually in Render → the log ends with
`[survey-tick] ok ...`; the dashboard banner (if shown) disappears.

## 5. File uploads on Render (persistent storage)

Render web-service disks are ephemeral: hero images, logos and résumés written by the API are lost
on every deploy or restart, and the logo URLs stored in settings then return 404.

**Recommended — Render Persistent Disk (no code or URL changes):**
- Requires a paid instance type (which also stops the service sleeping).
- Mount path: `/opt/render/project/src/backend/uploads` (the folder the code already uses);
  size 1 GB is ample.
- Existing URLs keep working: the app still serves `/uploads/hero/...` and
  `/uploads/settings/...` from that folder.
- The disk hides the `uploads` files that are in git, so after the first deploy with the disk,
  re-upload the current logo (and any hero images) through the admin tool, or copy them in with
  Render Shell.
- Trade-offs: a service with a disk runs as a single instance and has a brief pause on deploys.
  Include the disk in backups (Render takes daily snapshots).

**Résumés** should not live on the web server at all: they are already emailed to
`RECEIVER_EMAIL`. Set `DELETE_RESUME_AFTER_EMAIL=true` so the file is removed after sending. If
résumés must be retained, store them in private, encrypted object storage (e.g. AWS S3 or
Cloudflare R2 with a private bucket and short-lived signed URLs) — that requires a small code
change and is not done here.

**Alternative for images — object storage/CDN** (S3/R2/Cloudinary): needs upload-code changes;
keep old URLs working by redirecting `/uploads/hero/*` and `/uploads/settings/*` to the bucket.

## 5b. Super Admin sessions (same-origin proxy, no extra domain)

The dashboard (`/admin`) shares its origin with the main website, and the API stays at
`https://dovehealthservices.onrender.com`. `onrender.com` is on the Public Suffix List, so a
cookie set by the Render address is a *third-party* cookie for `dovehealthservices.com` and
browsers block it. Instead:

- **Same-origin proxy:** Netlify forwards `https://dovehealthservices.com/api/survey/*` to Render
  (`frontend/netlify.toml`). The dashboard only calls its own origin, so the session cookie is a
  first-party cookie on `dovehealthservices.com`. No DNS change.
- **Signed proxy:** Netlify signs each forwarded request (`X-Nf-Sign`, HS256 with
  `SURVEY_PROXY_SECRET`, set to the same value in Netlify and Render). With the secret set, the API
  accepts sign-in and dashboard requests **only** when correctly signed (direct calls to Render get
  `403 PROXY_REQUIRED`, even with a valid cookie), and takes the visitor's IP from Netlify's
  `X-Nf-Client-Connection-Ip` (otherwise all requests would share Netlify's IPs in rate limits and
  audit logs). Unsigned headers are ignored. Public survey endpoints work either way.
  Check after deploying: `https://dovehealthservices.com/api/survey/public/health` must show
  `"via":"netlify-signed"`.
- **Session cookie** `__Host-dove_admin_session`: `HttpOnly; Secure; SameSite=Strict; Path=/`, no
  `Domain`, lifetime = `SURVEY_SESSION_HOURS`. Never in a response body or browser storage;
  bearer tokens are refused. Server-side session: idle `SURVEY_SESSION_IDLE_MINUTES` (default 30),
  absolute `SURVEY_SESSION_HOURS`; revoked on logout, password change, 2FA change, deactivation,
  password reset and lockout after wrong 2FA codes / re-authentication. Failed sign-ins at the
  form are throttled per IP + account, per account and per IP with growing lock times, one
  generic `429` answer and no session revocation (`survey/README.md` §4, *Passwords*).
- **CSRF:** state-changing requests need the per-session `X-CSRF-Token` (held in the dashboard's
  memory) and an allowed `Origin`; `Sec-Fetch-Site: cross-site` is refused.
- **Password per sensitive action:** revealing a contact, exporting full contacts, changing admin
  sending/activating/resuming/retrying a campaign and deleting a response each need the
  password. `POST /auth/reauth` returns a **single-use** step-up token (2 minutes, bound to the
  session) held only in the memory of the dashboard code that asked — other scripts never see it.
- **Two-factor sign-in** (authenticator app, RFC 6238), 10 one-time recovery codes, no code
  replay; `SURVEY_REQUIRE_2FA=true` makes it mandatory. Lost phone: a recovery code, or
  `npm run survey:reset-admin-2fa -- --email <email>` in Render Shell (audited).
- **Credentials:** each Admin Panel user (Super Admin, Admin, Manager) has their own MongoDB
  account with a bcrypt hash (cost 12); sign-in never checks environment variables. **The Admin
  Panel and the website content tool have independent credentials:** `ADMIN_USER` / `ADMIN_PASS`
  open only the website tool, never an Admin Panel API, and `ADMIN_PASS` is refused as a Super
  Admin password. The first Super Admin is created once, directly in MongoDB, by the interactive
  `npm run seed:super-admin` (no environment variable; the password is typed hidden, stored only
  as a bcrypt hash, and is a *temporary* one that must be replaced at the first sign-in; the
  script is idempotent, never touches an existing Super Admin, and never reuses an older record:
the new Super Admin is always a fresh account). An old Super Admin record is deleted only by
`npm run survey:remove-old-super-admin` (interactive, confirms the database and the full email;
ends its sessions, deletes it with its 2FA secret, keeps audit history and all other data). Each session
  records a fingerprint of the account's current password hash, so any password change —
  self-service, a Super Admin reset, or the CLI — ends all of its sessions. Roles, temporary
  passwords, migration and rollback: `survey/README.md` §4. Lost Super Admin password:
  `npm run survey:reset-admin-password -- --email <email>` in Render Shell (audited).
- **Roles are enforced per endpoint**, not by the menu: Managers can reach only the appointment
  list/detail and status changes; Spam and Trash records are `404` for them, everything else `403`.
- **Deploy previews** (`<id>--dovehealthservices.netlify.app`) may call the API's public endpoints
  (CORS allows only this site's deploys), but are not an allowed origin for sign-in or dashboard
  changes, so the dashboard can't be signed in to from a preview (by design). Test public pages on a
  preview; test `/admin` on the live domain right after publishing.
- **Cold starts:** if the Render service is asleep, the first proxied request can exceed Netlify's
  proxy timeout (gateway error); the dashboard retries reads once. An always-on instance avoids it.

## 5c. Main website Content-Security-Policy (Report-Only)

`frontend/netlify.toml` sends `Content-Security-Policy-Report-Only` for the main website: scripts
only from the site itself; styles from the site, Google Fonts and inline `<style>` blocks (11
components use them); fonts from Google; images and API calls to the API only; no frames, plugins
or form posts elsewhere. Nothing is blocked; browsers report would-be violations to
`/api/csp-report` (Render logs: `[csp-report] directive=… blocked=… page=…`).

To enforce: watch the logs for 1–2 weeks of real traffic, adjust for any legitimate source, then
rename the header to `Content-Security-Policy` in `netlify.toml` and redeploy. Reports are sent
to `https://dovehealthservices.onrender.com/api/csp-report`. Locally, all 16
main-website routes produced no violations.

## 6. Remaining risks (known, not fixed here)

- **Same origin as the main website.** While a Super Admin is signed in, a malicious script on
  the main website (e.g. via a compromised dependency) could still *read* masked dashboard data
  and make non-sensitive changes (e.g. edit draft questions or campaigns) through the admin's
  cookie. It can't steal the session, reveal contacts, export contacts, send campaigns, delete
  responses, or create, promote, disable or reset admin accounts (those need the password each
  time). Full separation needs the
  dashboard on its own origin. Enforcing the main-website CSP (5c) is the main mitigation.

- SRV redirect advisory until the connection string is switched or Mongoose 9 is adopted.
- Website admin access is a single shared username/password in environment variables (no
  per-person accounts, no MFA, no audit trail). Rotate `ADMIN_PASS` if it may have been shared.
  It is independent of the Admin Panel (separate credentials; it opens no Admin Panel API).
- The employee area and the website admin endpoints each use one shared password (see §1, §1b).
- Uploads are lost on redeploy until persistent storage is configured (§5).
- `nodemailer` (unused by the survey) and `exceljs` sub-dependencies have open advisories; see
  `npm audit --omit=dev`.
