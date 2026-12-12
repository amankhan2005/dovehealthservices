import { useCallback, useEffect, useRef, useState } from "react";
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AlertCircle, ExternalLink, FileText, LogOut, MessageSquareText, ScanLine, ShieldCheck, UserRound } from "lucide-react";
import EmployeeQRCode from "../components/employee/EmployeeQRCode";
import EmployeeSignIn from "../components/employee/EmployeeSignIn";
import EmployeeSurveys from "../components/employee/EmployeeSurveys";
import EmployeeSurvey from "../components/employee/EmployeeSurvey";
import EmergencyNotice from "../components/layout/EmergencyNotice";
import RouteScrollTop from "../components/RouteScrollTop";
import { employeeApi, setCsrfToken } from "../components/employee/employeeApi";
import EmployeeProfile, { Avatar, PROFILE_CSS } from "./EmployeeProfile";
import Toast, { TOAST_CSS } from "./Toast";
import useReveal from "../hooks/useReveal";
import logo from "../assets/brand/dove-health-logo.svg";
import { MAIN_SITE_URL } from "./site";

const EMPLOYEE_CSS = `
  .emp-forms-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
  }

  @media (min-width: 900px) { .emp-forms-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

  .emp-card {
    display: flex;
    gap: 24px;
    padding: clamp(20px, 2.6vw, 28px);
    border: 1px solid var(--dh-line);
    border-radius: var(--dh-radius-lg);
    background: #fff;
    box-shadow: var(--dh-shadow-xs);
    transition: border-color 0.2s, box-shadow 0.2s;
  }
  .emp-card:hover { border-color: var(--dh-line-strong); box-shadow: var(--dh-shadow-sm); }

  .emp-card-body { display: flex; flex: 1; min-width: 0; flex-direction: column; align-items: flex-start; }

  .emp-card-body .emp-card-icon { color: var(--dh-dove); margin-bottom: 14px; }
  .emp-card-body h3 { font-size: 1.15rem; }

  .emp-card-body p {
    margin: 8px 0 22px;
    font-size: 15px;
    line-height: 1.65;
    color: var(--dh-ink-2);
  }

  .emp-card-body .dh-btn { margin-top: auto; min-height: 44px; padding: 0 18px; font-size: 14px; }

  .emp-qr { display: flex; flex-direction: column; align-items: center; gap: 10px; flex-shrink: 0; }

  .emp-qr-frame { padding: 8px; border: 1px solid var(--dh-line); border-radius: var(--dh-radius); background: #fff; }

  .emp-qr-svg { display: block; width: 124px; height: 124px; }

  .emp-qr-caption {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--dh-muted);
  }

  @media (max-width: 520px) {
    .emp-card { flex-direction: column; }
    .emp-qr { align-self: stretch; padding-top: 18px; border-top: 1px solid var(--dh-line); }
  }

  .emp-note {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    margin: 32px 0 0;
    padding: 18px 0 0;
    border-top: 1px solid var(--dh-line);
    font-size: 14.5px;
    line-height: 1.65;
    color: var(--dh-ink-2);
  }

  .emp-note svg { flex-shrink: 0; margin-top: 2px; color: var(--dh-dove); }

  .emp-signout {
    display: inline-flex; align-items: center; gap: 8px; min-height: 36px; padding: 0 12px;
    border: 1px solid var(--dh-line-strong); border-radius: var(--dh-radius); background: #fff;
    font-family: var(--dh-font-sans); font-size: 14px; font-weight: 600; color: var(--dh-ink); cursor: pointer;
    transition: border-color 0.2s, background-color 0.2s;
  }
  .emp-signout:hover { border-color: var(--dh-ink); background: var(--dh-paper); }
  .emp-signout:disabled { opacity: 0.6; cursor: default; }
  .emp-forms-loading { padding: 24px 0; font-size: 15px; color: var(--dh-muted); }

  .emp-status { min-height: calc(100vh - var(--dh-header-h)); display: grid; place-items: center; padding: 48px var(--dh-gutter); background: var(--dh-paper); text-align: center; }
  .emp-status p { display: flex; align-items: center; gap: 10px; margin: 0; font-size: 15px; color: var(--dh-ink-2); }
  .emp-status button { margin-left: 6px; border: 0; background: none; font: inherit; font-weight: 600; color: var(--dh-brand); text-decoration: underline; cursor: pointer; }

  /* Employee portal layout (employee.dovehealthservices.com) */
  .employee-portal { --ep-header-h: 64px; --ep-nav-h: 48px; --ep-sticky-top: var(--ep-header-h); }
  .employee-portal.is-signed-in { --ep-sticky-top: calc(var(--ep-header-h) + var(--ep-nav-h)); }
  .ep-header { position: sticky; top: 0; z-index: 40; border-bottom: 1px solid var(--dh-line); background: rgba(255, 255, 255, 0.97); backdrop-filter: blur(12px); }
  .ep-header-inner { display: flex; align-items: center; justify-content: space-between; gap: 16px; height: var(--ep-header-h); }
  .ep-brand { display: flex; align-items: center; gap: 12px; color: inherit; text-decoration: none; }
  .ep-brand img { display: block; height: 38px; width: auto; }
  .ep-pill { padding: 4px 10px; border: 1px solid var(--dh-line); border-radius: 999px; background: var(--dh-paper); font-size: 11px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: var(--dh-dove); white-space: nowrap; }
  .ep-user { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .ep-user-id { display: flex; align-items: center; gap: 10px; min-width: 0; padding: 4px 8px 4px 4px; border-radius: 999px; color: inherit; text-decoration: none; transition: background-color 0.2s; }
  .ep-user-id:hover { background: var(--dh-paper); }
  .ep-user-name { max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 14px; font-weight: 600; color: var(--dh-ink); }

  .ep-nav-rule { border-top: 1px solid var(--dh-line); }
  .ep-nav ul { display: flex; gap: 4px; height: var(--ep-nav-h); margin: 0 -14px; padding: 0; list-style: none; overflow-x: auto; scrollbar-width: none; }
  .ep-nav ul::-webkit-scrollbar { display: none; }
  .ep-nav a {
    position: relative; display: inline-flex; align-items: center; gap: 8px; height: 100%; padding: 0 14px;
    font-size: 14px; font-weight: 600; color: var(--dh-muted); text-decoration: none; white-space: nowrap; transition: color 0.2s;
  }
  .ep-nav a::after { content: ""; position: absolute; left: 10px; right: 10px; bottom: -1px; height: 2px; border-radius: 2px 2px 0 0; background: transparent; transition: background-color 0.2s; }
  .ep-nav a:hover { color: var(--dh-ink); }
  .ep-nav a.active { color: var(--dh-brand); }
  .ep-nav a.active::after { background: var(--dh-brand); }
  .ep-nav a:focus-visible { outline: 2px solid var(--dh-brand); outline-offset: -4px; border-radius: 6px; }

  .ep-main { min-height: calc(100vh - 160px); background: var(--dh-paper); }
  .ep-page { padding-block: clamp(24px, 4vw, 40px) clamp(40px, 6vw, 64px); }
  .ep-page-head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 8px 24px; margin-bottom: 24px; }
  .ep-page-head h1 { margin: 0; font-family: var(--dh-font-serif, inherit); font-size: clamp(1.6rem, 1.3rem + 1vw, 2.1rem); line-height: 1.2; color: var(--dh-ink); }
  .ep-page-head p { max-width: 640px; margin: 6px 0 0; font-size: 15px; line-height: 1.6; color: var(--dh-ink-2); }
  .ep-narrow { max-width: 880px; }

  .ep-feedback { display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; align-items: start; }
  @media (min-width: 1024px) {
    .ep-feedback { grid-template-columns: minmax(0, 1fr) 340px; }
    .ep-feedback-side { position: sticky; top: calc(var(--ep-sticky-top) + 16px); }
  }
  .ep-footer { border-top: 1px solid var(--dh-line); background: #fff; }
  .ep-footer-inner { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px 24px; padding-block: 22px; font-size: 13px; color: var(--dh-muted); }
  .ep-footer strong { color: var(--dh-ink); }
  .ep-signout-error { margin: 0; padding: 10px 14px; border-radius: var(--dh-radius); background: var(--dh-crisis-50); font-size: 13.5px; color: #9b1c14; }
  @media (max-width: 760px) { .ep-user-name { display: none; } .ep-user-id { padding: 0; } }
  @media (max-width: 640px) {
    .employee-portal { --ep-header-h: 58px; }
    .ep-pill { display: none; }
    .ep-brand img { height: 34px; }
    .ep-nav ul { gap: 0; margin: 0 calc(-1 * var(--dh-gutter, 16px)); }
    .ep-nav a { flex: 1 0 auto; justify-content: center; padding: 0 12px; }
  }
  @media (max-width: 380px) { .emp-signout span { display: none; } }
`;

function PageHead({ title, children }) {
  return (
    <div className="ep-page-head">
      <div>
        <h1>{title}</h1>
        {children && <p>{children}</p>}
      </div>
    </div>
  );
}

// Digital Forms (the default page after sign-in): the seven staff forms and their QR codes,
// exactly as configured on the server (backend/config/employeeForms.js).
function DigitalForms({ forms }) {
  return (
    <div className="dh-container ep-page">
      <PageHead title="Digital Forms">
        Staff forms and intake documents. Each form opens in a new tab; scanning its code loads the same
        form on a phone or tablet — useful when completing paperwork with a client.
      </PageHead>

      {!forms && <p className="emp-forms-loading" role="status">Loading forms…</p>}
      <div className="emp-forms-grid">
        {(forms || []).map((form) => (
          <article key={form.id} className="emp-card">
            <div className="emp-card-body">
              <FileText className="emp-card-icon" size={24} strokeWidth={1.6} aria-hidden="true" />
              <h3 className="dh-h3">{form.title}</h3>
              <p>{form.description}</p>
              <a
                href={form.url}
                target="_blank"
                rel="noopener noreferrer"
                className="dh-btn dh-btn--primary"
              >
                Open form
                <ExternalLink size={15} />
              </a>
            </div>

            <div className="emp-qr">
              <div className="emp-qr-frame">
                <EmployeeQRCode value={form.url} title={`QR code for ${form.title}`} />
              </div>
              <span className="emp-qr-caption">
                <ScanLine size={12} />
                Scan to open
              </span>
            </div>
          </article>
        ))}
      </div>

      <p className="emp-note">
        <ShieldCheck size={18} aria-hidden="true" />
        <span>
          Forms are hosted externally and open outside this site. Follow Dove
          Health's privacy procedures when handling completed paperwork.
        </span>
      </p>
    </div>
  );
}

// Former password-era cache of the forms list in sessionStorage: cleared, never used.
const LEGACY_SESSION_KEY = "dove_employee_access";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Feedback (/survey, or /survey/:key for another staff survey): the employee survey with
// the employee's own status (15-day cooldown, next eligible date) and submission history.
function Feedback({ onSessionEnded }) {
  const { key } = useParams();
  const [forms, setForms] = useState({ data: null, error: null });

  const loadForms = useCallback(() => {
    setForms((f) => ({ ...f, error: null }));
    employeeApi("/forms")
      .then((data) => setForms({ data, error: null }))
      .catch((err) => (err.status === 401 || err.status === 403 ? onSessionEnded(err.data?.code) : setForms({ data: null, error: err })));
  }, [onSessionEnded]);

  useEffect(() => {
    loadForms();
  }, [loadForms]);

  const formKey = key || forms.data?.defaultForm || (forms.error ? "employee-feedback" : null);
  return (
    <div className="dh-container ep-page">
      <PageHead title="Feedback">
        Tell us how things are going at Dove Health. Your feedback is linked to your verified account, and only
        you and authorised administrators can see your submissions.
      </PageHead>
      <div className="ep-feedback">
        <div>
          {formKey ? (
            <EmployeeSurvey
              key={formKey}
              formKey={formKey}
              embedded
              backTo={key ? { to: "/survey", label: "Back to Feedback" } : null}
              onSessionEnded={onSessionEnded}
              onSubmitted={loadForms}
            />
          ) : (
            <p className="emp-forms-loading" role="status">Loading the survey…</p>
          )}
        </div>
        <aside className="ep-feedback-side" aria-label="Your feedback status and history">
          <EmployeeSurveys data={forms.data} error={forms.error} onRetry={loadForms} currentKey={formKey} />
        </aside>
      </div>
    </div>
  );
}

function MyProfile(props) {
  return (
    <div className="dh-container ep-page ep-narrow">
      <PageHead title="My Profile">Keep your details up to date. Only you can view and edit your profile.</PageHead>
      <EmployeeProfile {...props} />
    </div>
  );
}

const NAV = [
  { to: "/", label: "Digital Forms", icon: FileText, end: true },
  { to: "/survey", label: "Feedback", icon: MessageSquareText },
  { to: "/profile", label: "My Profile", icon: UserRound },
];

/**
 * The employee portal (employee.dovehealthservices.com). Staff sign in with Google
 * (company Workspace accounts only, checked on the server). The session is an HttpOnly,
 * persistent cookie on this subdomain, so employees stay signed in after closing the
 * browser until it expires or they sign out; this code never sees it and stores no
 * token or identity in localStorage/sessionStorage. Every page asks the server.
 *   /          sign-in, or Digital Forms: the seven staff forms with QR codes
 *   /survey    Feedback: the employee survey (also /survey/<form> for other forms), status, history
 *   /profile   My Profile: the employee's own profile and photo
 * After Google sign-in the server redirects to /?signed_in=1, which shows a short toast once.
 */
export default function EmployeeApp() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [state, setState] = useState({ status: "loading" });
  const [forms, setForms] = useState(null);
  const [signOut, setSignOut] = useState({ busy: false, error: null });
  const [toast, setToast] = useState(null);
  const greeted = useRef(false);
  const notify = useCallback((t) => setToast({ id: Date.now(), ...t }), []);
  const dismissToast = useCallback(() => setToast(null), []);

  const load = useCallback(async () => {
    try {
      sessionStorage.removeItem(LEGACY_SESSION_KEY);
    } catch {
      // storage unavailable: nothing to clear
    }
    try {
      const cfg = await employeeApi("/config");
      if (!cfg.enabled) return setState({ status: "signed-out", enabled: false });
      try {
        const me = await employeeApi("/me");
        setCsrfToken(me.csrfToken);
        setState({ status: "signed-in", employee: me.employee });
      } catch (err) {
        if (err.status === 401 || err.status === 403) {
          setCsrfToken(null);
          setState({ status: "signed-out", enabled: true, notice: err.data?.code === "EMPLOYEE_DISABLED" ? "disabled" : null });
        } else throw err;
      }
    } catch (error) {
      setState({ status: "error", error });
    }
  }, []);

  useEffect(() => {
    load();
    // Restored from the back/forward cache (e.g. Back after signing out): ask the server
    // again instead of showing the old signed-in page.
    const onPageShow = (e) => {
      if (e.persisted) {
        setForms(null);
        setState({ status: "loading" });
        load();
      }
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [load]);

  useEffect(() => {
    // Not for search engines.
    let meta = document.querySelector('meta[name="robots"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "robots";
      document.head.appendChild(meta);
    }
    meta.content = "noindex, nofollow";
  }, []);

  // The session ended on the server (expired, signed out elsewhere, access removed).
  const sessionEnded = useCallback(
    (code) => {
      setCsrfToken(null);
      setForms(null);
      setState({ status: "signed-out", enabled: true, notice: code === "EMPLOYEE_DISABLED" ? "disabled" : "expired" });
      navigate("/", { replace: true });
    },
    [navigate]
  );

  const signedIn = state.status === "signed-in";

  // Just signed in with Google (?signed_in=1): say "Welcome, <first name>!" once, using the
  // first name from the verified Google identity (/me), then drop the flag from the address
  // so a refresh, bookmark or navigation doesn't greet again.
  const justSignedIn = params.get("signed_in") === "1";
  useEffect(() => {
    if (!justSignedIn || state.status === "loading") return;
    if (signedIn && !greeted.current) {
      greeted.current = true;
      const first = state.employee.givenName || String(state.employee.name || "").trim().split(/\s+/)[0];
      notify({ title: first ? `Welcome, ${first}!` : "Welcome!" });
    }
    const next = new URLSearchParams(params);
    next.delete("signed_in");
    const search = next.toString();
    navigate({ pathname, search: search ? `?${search}` : "" }, { replace: true });
  }, [justSignedIn, signedIn, state, params, pathname, navigate, notify]);

  const onProfileChange = useCallback(
    (p) => setState((s) => (s.status === "signed-in" ? { ...s, employee: { ...s.employee, ...p } } : s)),
    []
  );
  useEffect(() => {
    if (!signedIn || forms) return;
    employeeApi("/resources")
      .then((d) => setForms(d.forms))
      .catch((err) => {
        if (err.status === 401 || err.status === 403) sessionEnded(err.data?.code);
        else setForms([]);
      });
  }, [signedIn, forms, sessionEnded]);

  useEffect(() => {
    if (signedIn && pathname === "/") document.title = "Digital Forms · Employee portal · Dove Health";
    if (state.status === "signed-out") document.title = "Employee portal · Sign in · Dove Health";
  }, [signedIn, pathname, state.status]);

  // Content arrives after sign-in is confirmed: let the page's reveal animation see it.
  useReveal(`${state.status}-${pathname}-${forms ? forms.length : "none"}`);

  // Sign-out ends the session on the server first; the page is only cleared once the
  // server confirms (or reports there was no session). Retries while the API wakes up.
  async function handleSignOut() {
    setSignOut({ busy: true, error: null });
    for (let attempt = 0; ; attempt += 1) {
      try {
        await employeeApi("/auth/logout", { method: "POST", body: {} });
        break;
      } catch (err) {
        if (err.status === 401) break;
        const transient = err.status === 0 || err.status === 502 || err.status === 503 || err.status === 504;
        if (transient && attempt < 3) {
          await sleep(1500 * (attempt + 1));
          continue;
        }
        setSignOut({ busy: false, error: "We couldn't sign you out because the server didn't respond. You're still signed in — please try again." });
        return;
      }
    }
    setSignOut({ busy: false, error: null });
    setToast(null);
    setCsrfToken(null);
    setForms(null);
    setState({ status: "signed-out", enabled: true, notice: "signed_out" });
    navigate("/", { replace: true });
  }

  let body;
  if (state.status === "loading") {
    body = (
      <div className="emp-status">
        <p role="status">Checking your sign-in…</p>
      </div>
    );
  } else if (state.status === "error") {
    body = (
      <div className="emp-status">
        <p role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          {state.error.message}
          <button type="button" onClick={load}>Try again</button>
        </p>
      </div>
    );
  } else if (state.status === "signed-out") {
    // Any address on this site shows the sign-in page while signed out.
    body = <EmployeeSignIn error={params.get("error")} notice={state.notice} enabled={state.enabled} />;
  } else {
    body = (
      <Routes>
        <Route index element={<DigitalForms forms={forms} />} />
        <Route path="survey" element={<Feedback onSessionEnded={sessionEnded} />} />
        <Route path="survey/:key" element={<Feedback onSessionEnded={sessionEnded} />} />
        <Route path="profile" element={<MyProfile onSessionEnded={sessionEnded} onProfileChange={onProfileChange} notify={notify} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  return (
    <div className={`employee-portal${signedIn ? " is-signed-in" : ""}`}>
      <style>{EMPLOYEE_CSS + PROFILE_CSS + TOAST_CSS}</style>
      <RouteScrollTop />
      <a href="#main" className="dh-visually-hidden">Skip to content</a>
      <header className="ep-header">
        <div className="dh-container ep-header-inner">
          <Link to="/" className="ep-brand" aria-label="Dove Health employee portal — home">
            <img src={logo} alt="Dove Health" width={3951} height={1864} />
            <span className="ep-pill">Employee portal</span>
          </Link>
          {signedIn && (
            <div className="ep-user">
              <Link to="/profile" className="ep-user-id" title={state.employee.email} aria-label={`My Profile — ${state.employee.displayName || state.employee.name}`}>
                <Avatar name={state.employee.displayName || state.employee.name} src={state.employee.photoUrl} size={34} />
                <span className="ep-user-name">{state.employee.displayName || state.employee.name}</span>
              </Link>
              <button type="button" className="emp-signout" onClick={handleSignOut} disabled={signOut.busy} aria-busy={signOut.busy}>
                <LogOut size={16} aria-hidden="true" />
                <span>{signOut.busy ? "Signing out…" : "Sign out"}</span>
              </button>
            </div>
          )}
        </div>
        {signedIn && (
          <div className="ep-nav-rule">
            <nav className="ep-nav dh-container" aria-label="Employee portal">
              <ul>
                {NAV.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <NavLink to={item.to} end={item.end}>
                        <Icon size={16} aria-hidden="true" />
                        {item.label}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
        )}
        {signOut.error && (
          <div className="dh-container" style={{ paddingBottom: 12 }}>
            <p className="ep-signout-error" role="alert">{signOut.error}</p>
          </div>
        )}
      </header>
      <main id="main" className="ep-main dh-main" style={{ paddingTop: 0 }}>
        <div key={pathname} className="dh-route">{body}</div>
      </main>
      <Toast toast={toast} onDismiss={dismissToast} />
      <EmergencyNotice />
      <footer className="ep-footer">
        <div className="dh-container ep-footer-inner">
          <span>© {new Date().getFullYear()} Dove Healthcare Services, LLC · For Dove Health staff only</span>
          <a href={MAIN_SITE_URL} style={{ color: "inherit" }}>dovehealthservices.com</a>
        </div>
      </footer>
    </div>
  );
}
