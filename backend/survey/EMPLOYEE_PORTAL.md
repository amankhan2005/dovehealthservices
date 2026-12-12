# Employee portal (employee.dovehealthservices.com) and public client feedback

| Experience | URL | Who | Sign-in |
|---|---|---|---|
| Public client feedback | `https://dovehealthservices.com/survey` (old links `/survey/client?invite=…` still work) | Anyone | None |
| Employee portal: sign-in, then **Digital Forms** (7 QR forms) | `https://employee.dovehealthservices.com/` | Dove Health staff | Google only (company Workspace accounts) |
| **Feedback**: the employee survey, status and history | `https://employee.dovehealthservices.com/survey` | Signed-in staff | (same session) |
| **My Profile**: the employee's own profile and photo | `https://employee.dovehealthservices.com/profile` | Signed-in staff | (same session) |
| Super Admin | `https://dovehealthservices.com/admin` → **Employee portal** | Super Admin | Existing email + password + 2FA |

The employee survey is **not** public any more:
* `/api/survey/public/surveys/employee` answers 404, and `dovehealthservices.com/survey/employee` shows "not found".
* Old employee invitation links point people to the portal.
* Invitation and "Send survey link" emails for employees link to `https://employee.dovehealthservices.com/survey`.

## How it fits together

```
dovehealthservices.com ─────────┐   ONE Netlify site, ONE deploy (frontend/), two domains
employee.dovehealthservices.com ┘   (the employee domain is a domain alias of the same site)
   │  index.html → src/main.jsx: host "employee.*" → src/employee/EmployeeApp.jsx, else the website
   │  portal.html (main domain /survey, /admin) → src/portal/
   │
   └── /api/survey/* (same origin, either domain) ──► Netlify signed proxy (X-Nf-Sign) ──► Render API

Employee sign-in (all on employee.dovehealthservices.com):
   "Continue with Google" → GET /api/survey/employee/auth/google/start  (state, nonce, PKCE S256 → OAuth cookie)
   Google → GET /api/survey/employee/auth/google/callback?code&state
      The server exchanges the code with the client secret, then verifies the ID token:
      Google's keys, issuer, audience, expiry, nonce, email_verified, the exact company
      domain and the Workspace "hd" claim.
      It revokes any session the browser already had, issues a new session cookie,
      and sends a 303 to https://employee.dovehealthservices.com/?signed_in=1 (or /?error=<reason>).
      signed_in=1 carries no identity: the page shows a short "Welcome, <first name>!" toast
      once (Google's verified given_name, from /me), then removes the flag from the address.
```

### Authentication and sessions

**Identity.** It is taken only from Google's verified ID token, then from the server-side session. The browser never supplies a name or email; anything it sends is ignored, and a test checks this.

**Domain rule** (`lib/employeeIdentity.js`):
* The email is parsed, and its domain must *equal* an entry of `EMPLOYEE_ALLOWED_EMAIL_DOMAINS`.
* Non-ASCII characters, subdomains and lookalike domains are rejected.
* Google's `hd` claim must match by default.

**Employee session cookie**: `__Host-dove_employee_session`.
* HttpOnly, Secure, SameSite=Strict, `Path=/`.
* Host-only on `employee.dovehealthservices.com`, with no `Domain` attribute, so it is never sent to the main site.
* **Persistent**: `Max-Age` equals `EMPLOYEE_SESSION_HOURS` (default 30 days). Employees stay signed in after closing the browser.
* Every request is checked on the server: the session record must exist, not be revoked, not have expired, and have been used within `EMPLOYEE_SESSION_IDLE_MINUTES` (default 7 days).
* Sign-in issues a new session id and revokes any earlier one (session-fixation protection).
* Sign-out revokes the session on the server and clears the cookie. It clears the cookie even if the session had already ended.
* The browser stores nothing in localStorage or sessionStorage, and the page re-checks the session when restored from the back/forward cache.

**OAuth round trip**: `__Host-dove_employee_oauth`, SameSite=Lax, 10 minutes, single use, signed by the server.

**CSRF and origin**: state-changing requests need the per-session `X-CSRF-Token`. They must come from `EMPLOYEE_PORTAL_URL`; the main site's origin is refused.

**Separation from Super Admin.** The admin session is `__Host-dove_admin_session` on `dovehealthservices.com`. The two systems differ in every respect:
* JWT audience;
* cookie and host;
* session collection;
* CSRF key;
* logout endpoint.

Neither session opens the other's API, and signing out of one never affects the other.

### Surveys and submissions

* **The 15-day rule** (`services/employeeForms.js`) is enforced on the server, in whole days in `EMPLOYEE_TIME_ZONE`, and separately for each form.
* **Atomic claim.** Each submission first claims a unique (employee, form) record. Parallel requests, other browsers, signing in again and direct API calls are all refused until the next date.
* **Survey switch.** A form is open only while both its own switch (**Employee portal → Forms**) and the survey's switch (**Surveys** page) are on.
* **Storage.** Submissions are saved in `survey_responses` with `source: "employee_portal"` and the verified account. The history is kept in `survey_employee_submissions`, and earlier submissions are never overwritten.
* **Invitations.** A portal submission also marks that employee's open invitation emails as completed, matched by a keyed hash of the email.

### Super Admin views

* **Employee portal → Submissions** lists every portal submission: the verified name (masked email), survey, date and time, and next eligible date.
* **Opening a submission** shows the verified **full** company email and all answers. The view is recorded in the audit log.
* **Earlier responses.** Responses from before the portal (public link) remain on the **Employee feedback** page.

### Super Admin sign-out (bug fixed)

**Root cause.** The dashboard cleared its own state whatever `POST /auth/logout` answered. The API also answered an ended session with a bare 401 and didn't clear its cookie. So when the request failed (a 502/504 while Render woke up, a lost CSRF token, a network error), the session and cookie survived, and the next page load signed the admin back in.

**Now:**
* The dashboard retries while the API wakes up.
* It closes only when the server confirms the logout, or confirms there was no session. Otherwise it says so and stays signed in.
* The API always clears the cookie, with matching attributes, and revokes any session still on record (which needs the CSRF token).
* The page re-checks the session when it's restored from the back/forward cache.

### Portal layout

A compact header (logo, "Employee portal", photo or initials, name, Sign out) and three sections below it. Navigation happens in the browser; direct links and refreshes work, because Netlify serves the app for every path on the employee host.

| Section | Path | Content |
|---|---|---|
| Digital Forms (default) | `/` | The seven forms from `backend/config/employeeForms.js`, unchanged, each with its QR code |
| Feedback | `/survey`, `/survey/<form>` | The employee survey (same questions, validation and consent), the 15-day status with the next eligible date, and the employee's own history |
| My Profile | `/profile` | View or edit the employee's own profile |

### My Profile

**Access.** API: `GET`/`PUT /api/survey/employee/profile`, plus `POST`/`DELETE`/`GET /api/survey/employee/profile/photo`.
* All of them need the employee session; `PUT`, `POST` and `DELETE` also need CSRF and the portal origin.
* The URLs contain no id: the account always comes from the server-side session, so an employee can read and change only their own profile.

**Fields.** First and last name, date of birth, designation, about me, LinkedIn URL and photo.
* Names default to Google's `given_name` and `family_name`. These are saved at sign-in in `googleGivenName` and `googleFamilyName`, and are never overwritten by edits.
* Validation runs on the server (zod, strict):
  * Unknown fields are rejected, so the email, Google id, account id and domain can't be changed.
  * The date of birth must be a real past date (age 14–110). It is stored encrypted in `profileDobEnc`, like the email.
  * LinkedIn URLs must be `https://` on `linkedin.com` (`/in/`, `/pub/` or `/company/`).

**Photos.**
* **Storage.** Photos go in MongoDB GridFS (bucket `survey_employee_photos`), as binary chunks; the account stores only the file id. They are not kept as base64 in the account document, and not on Render's disk, which is temporary and publicly served (`SECURITY.md` §5).
* **Upload checks.**
  * JPEG, PNG or WebP only, detected from the file's bytes, not its name or the browser's type. Up to 2 MB, one file.
  * SVG, HTML, GIF and truncated or disguised files are rejected.
  * EXIF, XMP, comments and text chunks (e.g. GPS location) are removed before saving.
  * Replacing or removing a photo deletes the old file.
* **Serving.** Served only to the owner, with `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'; sandbox` and `Cache-Control: no-store`. The last one means the next person on a shared computer is never shown the previous employee's cached photo.

## Data and migration

There are no destructive changes and no data migration. Existing responses, client feedback, QR forms (`backend/config/employeeForms.js`), recipients and campaigns are untouched.

The portal's collections are `survey_employee_forms`, `survey_employee_accounts`, `survey_employee_sessions`, `survey_employee_form_states` and `survey_employee_submissions`, plus the GridFS bucket `survey_employee_photos` (`.files`/`.chunks`). They are created as they're used.

My Profile only **adds** optional fields to `survey_employee_accounts`: `googleGivenName`, `googleFamilyName`, `profile.*` and `profileDobEnc`. They all have defaults, so existing accounts need no migration, and Google's names fill in at the next sign-in.

## Configuration (not done by this change)

### Render (API)

| Variable | Value | |
|---|---|---|
| `EMPLOYEE_PORTAL_URL` | `https://employee.dovehealthservices.com` | required |
| `GOOGLE_OAUTH_CLIENT_ID` | Google Cloud → Credentials → the Web client's Client ID | required |
| `GOOGLE_OAUTH_CLIENT_SECRET` | same client → Client secret (Render only) | required, secret |
| `EMPLOYEE_ALLOWED_EMAIL_DOMAINS` | `dovehealthservices.com` (confirm with the Workspace admin) | required |
| `EMPLOYEE_REQUIRE_GOOGLE_WORKSPACE` | `true` | optional (default) |
| `EMPLOYEE_SESSION_HOURS` | `720` (30 days) | optional (default) |
| `EMPLOYEE_SESSION_IDLE_MINUTES` | `10080` (7 days) | optional (default) |
| `EMPLOYEE_TIME_ZONE` | `America/New_York` | optional (default) |

* **Keep unchanged:** `SURVEY_JWT_SECRET`, `SURVEY_DATA_ENCRYPTION_KEY`, `SURVEY_DATA_HASH_KEY`, `SURVEY_PROXY_SECRET`, `SURVEY_EMAIL_TRANSPORT=log`, `SURVEY_PUBLIC_URL`, `NODE_ENV=production`, `ADMIN_*` and all others.
* **Don't add** `https://employee.dovehealthservices.com` to `SURVEY_PORTAL_ORIGINS`. That list is for the admin dashboard; the employee API checks its own origin.
* **Can be deleted** after deploying: `EMPLOYEE_PORTAL_PASSWORD` and `EMPLOYEE_ACCESS_MAX_FAILS`, which are no longer read.

### Netlify

* **Site:** the existing site, which also serves `https://dovehealthservices.netlify.app`. Its build assets are identical to `dovehealthservices.com`'s.
* **Domain management → Add a domain alias:** `employee.dovehealthservices.com`. Use the same site and the same deploy, with no separate site and no new build.
* **Rules and variables:** none new. `frontend/netlify.toml` already contains the employee-domain rules, and `SURVEY_PROXY_SECRET` signs `/api/survey/*` on every domain of the site.

### DNS (GoDaddy, nameservers `ns55/ns56.domaincontrol.com`)

| Type | Host / Name | Value / Points to | TTL |
|---|---|---|---|
| CNAME | `employee` | `dovehealthservices.netlify.app` | 1 hour (default) |

Then, in Netlify, **Domain management → HTTPS → Verify DNS configuration**. Netlify issues the Let's Encrypt certificate for `employee.dovehealthservices.com` automatically once the CNAME resolves. Confirm the certificate before setting `EMPLOYEE_PORTAL_URL` and sending staff there.

### Google Cloud OAuth

* **OAuth consent screen:** user type **Internal**, scopes `openid`, `email`, `profile`.
* **Credentials → OAuth client ID → Web application:**
  * Authorized JavaScript origin: `https://employee.dovehealthservices.com`
  * Authorized redirect URI: `https://employee.dovehealthservices.com/api/survey/employee/auth/google/callback`
  * Remove the earlier `https://dovehealthservices.com/...` redirect URI if it was added.
