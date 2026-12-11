import { useCallback, useEffect, useState } from "react";
import { Link, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AlertCircle, BadgeCheck, ExternalLink, FileText, LogOut, ScanLine, ShieldCheck } from "lucide-react";
import PageHero from "../components/ui/PageHero";
import EmployeeQRCode from "../components/employee/EmployeeQRCode";
import EmployeeSignIn from "../components/employee/EmployeeSignIn";
import EmployeeSurveys from "../components/employee/EmployeeSurveys";
import EmployeeSurvey from "../components/employee/EmployeeSurvey";
import EmergencyNotice from "../components/layout/EmergencyNotice";
import RouteScrollTop from "../components/RouteScrollTop";
import { employeeApi, setCsrfToken } from "../components/employee/employeeApi";
import useReveal from "../hooks/useReveal";
import logo from "../assets/brand/dove-health-logo.svg";
import { MAIN_SITE_URL } from "./site";

const EMPLOYEE_CSS = `
  .emp-forms-head { margin-bottom: 40px; }
  .emp-forms-head .dh-lead { margin-top: 0; }

  .emp-forms-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
  }

  @media (min-width: 900px) { .emp-forms-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

  .emp-card {
    display: flex;
    gap: 24px;
    padding: clamp(22px, 3vw, 32px);
    border: 1px solid var(--dh-line);
    border-radius: var(--dh-radius-lg);
    background: #fff;
  }

  .emp-card-body { display: flex; flex: 1; min-width: 0; flex-direction: column; align-items: flex-start; }

  .emp-card-body .emp-card-icon { color: var(--dh-dove); margin-bottom: 18px; }
  .emp-card-body h3 { font-size: 1.2rem; }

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

  /* Signed-in bar (Google account) */
  .emp-account { border-bottom: 1px solid var(--dh-line); background: #fff; }
  .emp-account-inner { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 20px; padding-block: 14px; }
  .emp-account-who { display: flex; align-items: center; gap: 10px; min-width: 0; font-size: 14.5px; color: var(--dh-ink-2); }
  .emp-account-who svg { flex-shrink: 0; color: var(--dh-success); }
  .emp-account-who strong { color: var(--dh-ink); }
  .emp-account-who span span { overflow-wrap: anywhere; }
  .emp-signout {
    display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 0 14px;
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
  .ep-header { position: sticky; top: 0; z-index: 40; border-bottom: 1px solid var(--dh-line); background: rgba(255, 255, 255, 0.95); backdrop-filter: blur(12px); }
  .ep-header-inner { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 76px; }
  .ep-brand { display: flex; align-items: center; gap: 14px; color: inherit; text-decoration: none; }
  .ep-brand img { display: block; height: 52px; width: auto; }
  .ep-pill { padding: 5px 11px; border: 1px solid var(--dh-line); border-radius: 999px; background: var(--dh-paper); font-size: 11.5px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: var(--dh-dove); }
  .ep-user { display: flex; align-items: center; gap: 14px; }
  .ep-user-name { text-align: right; font-size: 14px; line-height: 1.3; color: var(--dh-ink); }
  .ep-user-name small { display: block; font-size: 12.5px; color: var(--dh-muted); overflow-wrap: anywhere; }
  .ep-main { min-height: calc(100vh - 160px); }
  .ep-footer { border-top: 1px solid var(--dh-line); background: #fff; }
  .ep-footer-inner { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px 24px; padding-block: 22px; font-size: 13px; color: var(--dh-muted); }
  .ep-footer strong { color: var(--dh-ink); }
  .ep-signout-error { margin: 0; padding: 10px 14px; border-radius: var(--dh-radius); background: var(--dh-crisis-50); font-size: 13.5px; color: #9b1c14; }
  @media (max-width: 640px) {
    .ep-pill, .ep-user-name { display: none; }
    .ep-brand img { height: 44px; }
  }
`;

function EmployeeHome({ forms, employee, onSessionEnded }) {
  return (
    <div className="employee-page">
      <style>{EMPLOYEE_CSS}</style>

      {/* HEADER */}
      <PageHero breadcrumb="Dove Health > Employee" title="Employee resources">
        Staff forms and intake documents. Open a form in your browser, or scan
        its code to fill it out on a phone or tablet.
      </PageHero>

      {/* SIGNED-IN ACCOUNT (verified Google identity) */}
      <div className="emp-account">
        <div className="dh-container emp-account-inner">
          <p className="emp-account-who">
            <BadgeCheck size={18} aria-hidden="true" />
            <span>
              Signed in as <strong>{employee.name}</strong> · <span>{employee.email}</span>
            </span>
          </p>
        </div>
      </div>

      {/* FORMS */}
      <section className="dh-section dh-section--tight dh-section--paper">
        <div className="dh-container">
          <div className="dh-grid emp-forms-head" data-reveal>
            <h2 className="dh-h2 dh-col-5">Forms</h2>
            <p className="dh-lead dh-col-7">
              Each form opens in a new tab. Scanning the code loads the same form on
              a mobile device — useful when completing paperwork with a client.
            </p>
          </div>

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
      </section>

      {/* EMPLOYEE SURVEYS (below the seven forms; a survey opens at /survey on this site) */}
      <EmployeeSurveys onSessionEnded={onSessionEnded} />
    </div>
  );
}

// Former password-era cache of the forms list in sessionStorage: cleared, never used.
const LEGACY_SESSION_KEY = "dove_employee_access";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// The survey at /survey (the portal's default form) or /survey/:key.
function SurveyRoute({ onSessionEnded }) {
  const { key } = useParams();
  const [formKey, setFormKey] = useState(key || null);
  const [error, setError] = useState(null);
  useEffect(() => {
    if (key) return setFormKey(key);
    employeeApi("/forms")
      .then((d) => setFormKey(d.defaultForm || "employee-feedback"))
      .catch((err) => (err.status === 401 || err.status === 403 ? onSessionEnded(err.data?.code) : setError(err)));
  }, [key, onSessionEnded]);
  if (error) {
    return (
      <div className="emp-status">
        <p role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          {error.message}
        </p>
      </div>
    );
  }
  if (!formKey) {
    return (
      <div className="emp-status">
        <p role="status">Loading the survey…</p>
      </div>
    );
  }
  return <EmployeeSurvey formKey={formKey} onSessionEnded={onSessionEnded} />;
}

/**
 * The employee portal (employee.dovehealthservices.com). Staff sign in with Google
 * (company Workspace accounts only, checked on the server). The session is an HttpOnly,
 * persistent cookie on this subdomain, so employees stay signed in after closing the
 * browser until it expires or they sign out; this code never sees it and stores no
 * token or identity in localStorage/sessionStorage. Every page asks the server.
 *   /          sign-in, or the dashboard: identity, the seven staff forms with QR codes, Employee Surveys
 *   /survey    the employee survey (also /survey/<form> for other forms)
 */
export default function EmployeeApp() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [state, setState] = useState({ status: "loading" });
  const [forms, setForms] = useState(null);
  const [signOut, setSignOut] = useState({ busy: false, error: null });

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
    if (signedIn && pathname === "/") document.title = "Employee portal · Dove Health";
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
        <Route index element={<EmployeeHome forms={forms} employee={state.employee} onSessionEnded={sessionEnded} />} />
        <Route path="survey" element={<SurveyRoute onSessionEnded={sessionEnded} />} />
        <Route path="survey/:key" element={<SurveyRoute onSessionEnded={sessionEnded} />} />
        <Route path="*" element={<EmployeeHome forms={forms} employee={state.employee} onSessionEnded={sessionEnded} />} />
      </Routes>
    );
  }

  return (
    <div className="employee-portal">
      <style>{EMPLOYEE_CSS}</style>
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
              <p className="ep-user-name">
                <strong>{state.employee.name}</strong>
                <small>{state.employee.email}</small>
              </p>
              <button type="button" className="emp-signout" onClick={handleSignOut} disabled={signOut.busy} aria-busy={signOut.busy}>
                <LogOut size={16} aria-hidden="true" />
                {signOut.busy ? "Signing out…" : "Sign out"}
              </button>
            </div>
          )}
        </div>
        {signOut.error && (
          <div className="dh-container" style={{ paddingBottom: 12 }}>
            <p className="ep-signout-error" role="alert">{signOut.error}</p>
          </div>
        )}
      </header>
      <main id="main" className="ep-main dh-main" style={{ paddingTop: 0 }}>
        <div key={pathname} className="dh-route">{body}</div>
      </main>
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
