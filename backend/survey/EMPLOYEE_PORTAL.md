# Employee page (Google sign-in) and public client feedback

| Experience | URL | Who | Sign-in |
|---|---|---|---|
| Client feedback | `https://dovehealthservices.com/feedback` (also `/survey/client`) | Anyone | None |
| Employee page | `https://dovehealthservices.com/employee` | Dove Health staff | Google only, company Workspace accounts |
| Employee survey | `https://dovehealthservices.com/employee/surveys/<form>` | Signed-in staff | (same session) |
| Super Admin | `https://dovehealthservices.com/admin` → **Employee area** | Super Admin | Existing email + password + 2FA |

There is no separate employee website or subdomain. The existing Employee page is part of the
main website. It keeps its staff forms with QR codes, and adds the employee's surveys, which open
inside the page.

## How it fits together

```
Browser ── dovehealthservices.com/employee (main website, index.html)
   │
   └── /api/survey/employee/* (same origin) ──► Netlify signed proxy (X-Nf-Sign) ──► Render API
                                                                                    │
   "Continue with Google" → GET /api/survey/employee/auth/google/start              │
        302 to Google (state, nonce, PKCE S256)                                     │
   Google → GET /api/survey/employee/auth/google/callback?code&state ───────────────┘
        The server exchanges the code with the client secret and verifies the ID token
        (Google's keys, issuer, audience, expiry, nonce), email_verified, the exact company
        domain and Workspace "hd". It sets the session cookie, then 303 → /employee
        (or /employee?error=<reason>).
```

* **Identity** comes only from Google's ID token, verified on the server. The browser never sends an email or a name. Any it does send is ignored, and a test checks this.
* **Domain rule** (`lib/employeeIdentity.js`): the email is parsed and its domain must *equal* an entry of `EMPLOYEE_ALLOWED_EMAIL_DOMAINS`. Subdomains, lookalike domains and non-ASCII characters are refused, and by default Google's `hd` claim must match (a Workspace-managed account).
* **Sessions**: `__Host-dove_employee_session` is HttpOnly, Secure, SameSite=Strict, host-only on the website's domain, lasts 8 hours with a 60-minute idle limit, and can be revoked.
  * It sits beside the admin cookie but is completely separate from it: a different JWT audience, cookie, session store and CSRF key.
  * Changes need the per-session `X-CSRF-Token` and the website's origin.
* **The OAuth round trip** uses `__Host-dove_employee_oauth` (SameSite=Lax, 10 minutes, single use).
* **The staff forms with QR codes** (`backend/config/employeeForms.js`) are returned only to a signed-in employee by `GET /api/survey/employee/resources`. The former shared password and `POST /api/employee/access` have been removed.
* **The 15-day rule** (`services/employeeForms.js`) is enforced on the server in whole days in `EMPLOYEE_TIME_ZONE`: submitting on 11 December opens the survey again from midnight on 26 December.
  * Each submission atomically claims the (employee, form) record behind a unique index. Parallel requests, other browsers, signing out and in again, and direct API calls are all refused until the date.
  * Earlier submissions are kept.
* **Privacy**: employees see only their own surveys and history. Super Admins see each submission with the verified employee's name and masked email. Revealing an email needs the password confirmed and is audited, as are opening a submission and every change.

## Data and migration

There are **no destructive changes and no data migration.** New collections:

| Collection | Purpose |
|---|---|
| `survey_employee_forms` | Survey and form registry (name, description, question set, on/off, recurring or once, cool-down days, open and close dates) |
| `survey_employee_accounts` | Staff who signed in (keyed by Google `sub`; email encrypted, hashed and masked; can be switched off) |
| `survey_employee_sessions` | Sessions (TTL index) |
| `survey_employee_form_states` | Per employee and form: the last submission time (unique index) |
| `survey_employee_submissions` | History, one row per submission. Never overwritten |

Changes to existing data:

* **`survey_responses`** gains an optional `employeeAccount` field and a new `source` value, `employee_portal`. Existing documents are untouched.
* **The Employee Feedback Survey** becomes the form `employee-feedback`, created at start-up if missing. It uses the existing employee questions, which are still managed on the **Questions** page.
* **Responses** land in the same `survey_responses` collection, so Responses, Analytics and exports include them.
* **Earlier responses** came through the public link or invitations without a verified identity. They stay unchanged and aren't linked to employee accounts.

**Adding more surveys or forms later** works because the Employee page, eligibility, history and admin screens are generic over `survey_employee_forms`. Per-form question sets are the next step:

1. Extend `QUESTION_SETS` and `SURVEY_TYPES`.
2. Add a **New form** button on the dashboard.
3. Show the new question set on the Questions page.

## Configuration (not done by this change)

1. **Confirm the company domain** with the Google Workspace administrator. Public DNS for `dovehealthservices.com` shows Google Workspace mail, so `dovehealthservices.com` is expected.
2. **Google Cloud console** (Workspace admin):
   * OAuth consent screen: user type **Internal** (Dove Health Workspace accounts only).
   * Credentials → OAuth client ID → **Web application**:
     * Authorized JavaScript origins: `https://dovehealthservices.com`
     * Authorized redirect URIs: `https://dovehealthservices.com/api/survey/employee/auth/google/callback`
   * Scopes: `openid`, `email`, `profile`.
3. **Render (API) environment**:

| Variable | Value |
|---|---|
| `EMPLOYEE_PORTAL_URL` | `https://dovehealthservices.com` |
| `GOOGLE_OAUTH_CLIENT_ID` | from step 2 |
| `GOOGLE_OAUTH_CLIENT_SECRET` | from step 2 (secret: Render only, never Netlify, frontend or Git) |
| `EMPLOYEE_ALLOWED_EMAIL_DOMAINS` | `dovehealthservices.com` (after step 1) |
| `EMPLOYEE_REQUIRE_GOOGLE_WORKSPACE` | `true` (default) |
| `EMPLOYEE_TIME_ZONE` | `America/New_York` (default) |

   * `EMPLOYEE_PORTAL_PASSWORD` and `EMPLOYEE_ACCESS_MAX_FAILS` are no longer read. They can be deleted from Render after deploying.
   * Keep `SURVEY_EMAIL_TRANSPORT=log`.
4. **Netlify and DNS**: nothing new. The Employee page and `/api/survey/*` already run on the main domain through the existing signed proxy (`SURVEY_PROXY_SECRET`).
   * Make sure `www.dovehealthservices.com` redirects to `https://dovehealthservices.com`, which is Netlify's default for a primary domain. The sign-in cookies are tied to one host name, and Google returns to the apex domain.
5. **After deploying**:
   * **Dashboard → Employee area** shows "Employee sign-in is on" and the redirect URI to compare with Google Cloud.
   * Signing in with a company account shows the forms with QR codes and the surveys.
   * A personal Gmail account is refused with a clear message.

Until step 3 is done, the Employee page shows only a sign-in screen saying employee sign-in isn't available yet. The former password is gone in either case.

## Public employee survey link

`/survey/employee` and existing invitation links still accept responses, so existing campaigns keep working. A Super Admin can switch that public survey off under **Surveys**. This doesn't affect the Employee page, whose surveys are switched on or off under **Employee area → Forms**.
