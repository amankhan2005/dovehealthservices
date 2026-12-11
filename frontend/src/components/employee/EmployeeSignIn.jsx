import { AlertCircle, BadgeCheck, Info, Lock } from "lucide-react";
import { GOOGLE_SIGN_IN_URL } from "./employeeApi";

// Messages for /employee?error=… (the decision was made on the server from Google's
// verified token; this only explains it).
const ERRORS = {
  domain: "That Google account isn't a Dove Health company account. Please sign in with your official @dovehealthservices.com Google account.",
  workspace: "That account isn't managed by Dove Health's Google Workspace. Please use your official Dove Health company account.",
  unverified: "Google hasn't verified the email address of that account, so it can't be used here.",
  disabled: "Your access to the employee area has been turned off. Please contact the Dove Health office if you think this is a mistake.",
  expired: "Sign-in took too long or was interrupted. Please try again.",
  cancelled: "Sign-in was cancelled. Continue with Google when you're ready.",
  google: "We couldn't complete sign-in with Google. Please try again.",
  unavailable: "Employee sign-in isn't available right now. Please try again later.",
};

const NOTICES = {
  signed_out: "You've signed out of the employee area.",
  expired: "Your session has ended. Please sign in again.",
  disabled: ERRORS.disabled,
};

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

const CSS = `
  .emp-gate {
    min-height: calc(100vh - var(--dh-header-h));
    display: grid;
    place-items: center;
    padding: clamp(48px, 8vw, 96px) var(--dh-gutter);
    background: var(--dh-paper);
  }
  .emp-gate-card {
    width: 100%;
    max-width: 460px;
    padding: clamp(30px, 5vw, 44px);
    border: 1px solid var(--dh-line);
    border-radius: var(--dh-radius-lg);
    background: #fff;
    text-align: center;
    animation: dh-rise 0.8s var(--dh-ease-out) both;
  }
  .emp-gate-icon {
    width: 56px;
    height: 56px;
    margin: 0 auto 22px;
    display: grid;
    place-items: center;
    border-radius: var(--dh-radius);
    background: var(--dh-brand);
    color: #fff;
  }
  .emp-gate-card h1 {
    margin: 0 0 10px;
    font-family: var(--dh-font-display);
    font-size: 2rem;
    font-weight: 450;
    letter-spacing: -0.02em;
    color: var(--dh-ink);
  }
  .emp-gate-card > p { margin: 0 0 24px; font-size: 15px; line-height: 1.65; color: var(--dh-ink-2); }
  .emp-gate-card > .emp-gate-msg {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin: 0 0 14px;
    padding: 13px 14px;
    border-radius: var(--dh-radius);
    font-size: 14px;
    line-height: 1.55;
    text-align: left;
  }
  .emp-gate-msg svg { flex-shrink: 0; margin-top: 2px; }
  .emp-gate-msg--rule { background: var(--dh-sky-50); border: 1px solid var(--dh-sky-200); color: var(--dh-ink); font-weight: 500; }
  .emp-gate-msg--rule svg { color: var(--dh-brand); }
  .emp-gate-msg--error { background: var(--dh-crisis-50); color: #9b1c14; }
  .emp-gate-msg--info { background: var(--dh-paper); color: var(--dh-ink-2); }
  .emp-google {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    width: 100%;
    min-height: 54px;
    margin-top: 22px;
    padding: 0 20px;
    border: 1px solid var(--dh-line-strong);
    border-radius: var(--dh-radius);
    background: #fff;
    font-size: 15.5px;
    font-weight: 600;
    color: var(--dh-ink);
    text-decoration: none;
    box-shadow: 0 1px 2px rgba(15, 37, 64, 0.08);
    transition: border-color 0.2s, box-shadow 0.3s var(--dh-ease-out), transform 0.3s var(--dh-ease-out);
  }
  .emp-google:hover { border-color: #9fb3c8; transform: translateY(-1px); box-shadow: 0 12px 24px -14px rgba(15, 37, 64, 0.45); }
  .emp-google:active { transform: none; }
  .emp-google[aria-disabled="true"] { opacity: 0.5; pointer-events: none; }
  .emp-gate-card > .emp-gate-note { margin: 20px 0 0; font-size: 13px; color: var(--dh-muted); }
  @media (prefers-reduced-motion: reduce) { .emp-gate-card { animation: none; } .emp-google:hover { transform: none; } }
`;

/**
 * The Employee page's sign-in screen (replaces the former shared password).
 * Google is the only way in; the company-domain check happens on the server.
 */
export default function EmployeeSignIn({ error, notice, enabled = true }) {
  const errorText = ERRORS[error] || null;
  const noticeText = !errorText && notice ? NOTICES[notice] : null;

  return (
    <div className="emp-gate">
      <style>{CSS}</style>
      <div className="emp-gate-card">
        <div className="emp-gate-icon">
          <Lock size={22} aria-hidden="true" />
        </div>

        <h1>Employee access</h1>
        <p>This area is for Dove Health staff. Sign in with Google to continue.</p>

        {errorText && (
          <p className="emp-gate-msg emp-gate-msg--error" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{errorText}</span>
          </p>
        )}
        {noticeText && (
          <p className="emp-gate-msg emp-gate-msg--info" role="status">
            <Info size={16} aria-hidden="true" />
            <span>{noticeText}</span>
          </p>
        )}
        <p id="emp-account-rule" className="emp-gate-msg emp-gate-msg--rule">
          <BadgeCheck size={16} aria-hidden="true" />
          <span>Please sign in using your official Dove Health company Google account. Personal email accounts are not permitted.</span>
        </p>

        {enabled ? (
          <a href={GOOGLE_SIGN_IN_URL} className="emp-google" aria-describedby="emp-account-rule">
            <GoogleMark />
            Continue with Google
          </a>
        ) : (
          <p className="emp-gate-msg emp-gate-msg--info" role="status">
            <Info size={16} aria-hidden="true" />
            <span>{ERRORS.unavailable}</span>
          </p>
        )}

        <p className="emp-gate-note">Google confirms who you are; Dove Health never sees your Google password.</p>
      </div>
    </div>
  );
}
