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

## 1b. Employee area (main website `/employee`)

**Before:** the shared password was compared in the browser. Its value
(`VITE_EMPLOYEE_PASSWORD`, or the hard-coded fallback) and the full list of employee form links
were compiled into the public JavaScript, so anyone could read both without logging in.
**Treat the old password as public** and set a new one.

**Now:**
1. The employee page shows the same password screen. On submit, the browser sends the typed
   password over HTTPS to `POST /api/employee/access`.
2. The API compares it with `EMPLOYEE_PORTAL_PASSWORD` — a server-only environment variable —
   using a constant-time comparison. Missing/invalid input → `400`; wrong → `401`; not configured
   → `503` (fails closed); more than `EMPLOYEE_ACCESS_MAX_FAILS` (default 10) wrong attempts per IP
   in 15 minutes → `429`, even for the right password, until the window passes.
3. Only after a correct password does the API return the forms list
   (`backend/config/employeeForms.js`); responses are `Cache-Control: no-store`. The password is
   never stored or logged.
4. The browser keeps the returned forms in `sessionStorage` until the tab closes (same behaviour as
   before). No password or token is stored.

Verified: production builds of both websites contain no password, admin credential, API key,
database URL, webhook secret or employee form link — even when `VITE_EMPLOYEE_PASSWORD` is still
set in the build environment. (One `pdf.ac` link remains: the footer's public "Consent forms PRP"
link, added deliberately in commit `5c29916`.)

Limits of this design: it is one shared password, not per-person accounts. Anyone who has it can
pass it on, and it doesn't revoke access for someone who leaves — change the password when staff
leave. The form links themselves are not secret once opened; whoever has a link can open it.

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

## 6. Remaining risks (known, not fixed here)

- **Same origin as the main website.** The dashboard (`/admin`) now shares an origin with the
  main website. Its session token is kept in `sessionStorage` (per tab, cleared when the tab
  closes); any script running on the main website in the same tab could read it. The portal paths
  have a strict CSP, but the main website has none. Admins should use a dedicated tab for
  `/admin` and sign out when done; adding a CSP to the main website is recommended.

- SRV redirect advisory until the connection string is switched or Mongoose 9 is adopted.
- Website admin access is a single shared username/password in environment variables (no
  per-person accounts, no MFA, no audit trail). Rotate `ADMIN_PASS` if it may have been shared.
- The employee area and the website admin endpoints each use one shared password (see §1, §1b).
- Uploads are lost on redeploy until persistent storage is configured (§5).
- `nodemailer` (unused by the survey) and `exceljs` sub-dependencies have open advisories; see
  `npm audit --omit=dev`.
