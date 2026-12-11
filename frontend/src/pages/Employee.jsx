import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AlertCircle, BadgeCheck, ExternalLink, FileText, LogOut, ScanLine, ShieldCheck } from "lucide-react";
import PageHero from "../components/ui/PageHero";
import EmployeeQRCode from "../components/employee/EmployeeQRCode";
import EmployeeSignIn from "../components/employee/EmployeeSignIn";
import EmployeeSurveys from "../components/employee/EmployeeSurveys";
import EmployeeSurvey from "../components/employee/EmployeeSurvey";
import { employeeApi, setCsrfToken } from "../components/employee/employeeApi";
import useReveal from "../hooks/useReveal";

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
`;

function EmployeeContent({ forms, employee, onSignOut, signingOut, onSessionEnded }) {
  return (
    <div className="employee-page">
      <style>{EMPLOYEE_CSS}</style>

      {/* HEADER */}
      <PageHero breadcrumb="Dove Health > Employee" title="Employee resources">
        Staff forms and intake documents. Open a form in your browser, or scan
        its code to fill it out on a phone or tablet.
      </PageHero>

      {/* SIGNED-IN ACCOUNT (Google) */}
      <div className="emp-account">
        <div className="dh-container emp-account-inner">
          <p className="emp-account-who">
            <BadgeCheck size={18} aria-hidden="true" />
            <span>
              Signed in as <strong>{employee.name}</strong> · <span>{employee.email}</span>
            </span>
          </p>
          <button type="button" className="emp-signout" onClick={onSignOut} disabled={signingOut}>
            <LogOut size={16} aria-hidden="true" />
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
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

      {/* SURVEYS (open right here, at /employee/surveys/:key) */}
      <EmployeeSurveys onSessionEnded={onSessionEnded} />
    </div>
  );
}

// Former password-era cache of the forms list in sessionStorage: no longer used.
const LEGACY_SESSION_KEY = "dove_employee_access";

// Last confirmed signed-in employee (memory only), so moving between /employee and a
// survey doesn't flash a loading screen. The server re-checks the session every time.
let lastEmployee = null;

/**
 * Employee page. Staff sign in with Google (company Workspace accounts only, checked
 * on the server); the session is an HttpOnly cookie on this domain. Signed in, the
 * page shows the existing forms with QR codes and the employee's surveys, which open
 * inside this page at /employee/surveys/:key.
 */
export default function Employee() {
  const { key } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [state, setState] = useState(() => (lastEmployee ? { status: "signed-in", employee: lastEmployee } : { status: "loading" }));
  const [forms, setForms] = useState(null);
  const [signingOut, setSigningOut] = useState(false);

  const load = useCallback(async () => {
    if (!lastEmployee) setState({ status: "loading" });
    try {
      sessionStorage.removeItem(LEGACY_SESSION_KEY);
    } catch {
      // storage unavailable: nothing to clear
    }
    try {
      const cfg = await employeeApi("/config");
      if (!cfg.enabled) {
        lastEmployee = null;
        return setState({ status: "signed-out", enabled: false });
      }
      try {
        const me = await employeeApi("/me");
        setCsrfToken(me.csrfToken);
        lastEmployee = me.employee;
        setState({ status: "signed-in", employee: me.employee });
      } catch (err) {
        if (err.status === 401 || err.status === 403) {
          lastEmployee = null;
          setState({ status: "signed-out", enabled: true, notice: err.data?.code === "EMPLOYEE_DISABLED" ? "disabled" : null });
        } else throw err;
      }
    } catch (error) {
      setState({ status: "error", error });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // The session ended on the server (expired, signed out elsewhere, access removed).
  const sessionEnded = useCallback(
    (code) => {
      lastEmployee = null;
      setCsrfToken(null);
      setForms(null);
      setState({ status: "signed-out", enabled: true, notice: code === "EMPLOYEE_DISABLED" ? "disabled" : "expired" });
      navigate("/employee", { replace: true });
    },
    [navigate]
  );

  const signedIn = state.status === "signed-in";
  useEffect(() => {
    if (!signedIn || key || forms) return;
    employeeApi("/resources")
      .then((d) => setForms(d.forms))
      .catch((err) => {
        if (err.status === 401 || err.status === 403) sessionEnded(err.data?.code);
        else setForms([]);
      });
  }, [signedIn, key, forms, sessionEnded]);

  useEffect(() => {
    if (signedIn && !key) document.title = "Employee resources · Dove Health";
  }, [signedIn, key]);

  // Content arrives after sign-in is confirmed: let the page's reveal animation see it.
  useReveal(`${state.status}-${key || ""}-${forms ? forms.length : "none"}`);

  async function signOut() {
    setSigningOut(true);
    try {
      await employeeApi("/auth/logout", { method: "POST", body: {} });
    } catch {
      // The session is ended locally either way.
    }
    setSigningOut(false);
    lastEmployee = null;
    setCsrfToken(null);
    setForms(null);
    setState({ status: "signed-out", enabled: true, notice: "signed_out" });
    navigate("/employee", { replace: true });
  }

  if (state.status === "loading") {
    return (
      <div className="emp-status">
        <style>{EMPLOYEE_CSS}</style>
        <p role="status">Checking your sign-in…</p>
      </div>
    );
  }
  if (state.status === "error") {
    return (
      <div className="emp-status">
        <style>{EMPLOYEE_CSS}</style>
        <p role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          {state.error.message}
          <button type="button" onClick={load}>Try again</button>
        </p>
      </div>
    );
  }
  if (state.status === "signed-out") {
    return <EmployeeSignIn error={params.get("error")} notice={state.notice} enabled={state.enabled} />;
  }
  if (key) return <EmployeeSurvey formKey={key} onSessionEnded={sessionEnded} />;
  return <EmployeeContent forms={forms} employee={state.employee} onSignOut={signOut} signingOut={signingOut} onSessionEnded={sessionEnded} />;
}
