import { useState } from "react";
import { Lock, Eye, EyeOff, AlertCircle } from "lucide-react";
import { EMPLOYEE_SESSION_KEY } from "../../config/employeeConfig";
import { SERVER_BASE } from "../../api/publicSettings";

function storedForms() {
  try {
    const forms = JSON.parse(sessionStorage.getItem(EMPLOYEE_SESSION_KEY) || "null");
    return Array.isArray(forms) ? forms : null;
  } catch {
    return null;
  }
}

/**
 * Wraps the Employee page. The shared password is verified by the API; on
 * success the API returns the employee forms, which are passed to `children`
 * (a function) and remembered for the browser tab session.
 */
export default function EmployeePasswordGate({ children }) {
  const [forms, setForms] = useState(storedForms);
  const [value, setValue] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!value || checking) return;
    setChecking(true);
    setError("");
    try {
      const res = await fetch(`${SERVER_BASE}/api/employee/access`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: value }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.forms)) {
        sessionStorage.setItem(EMPLOYEE_SESSION_KEY, JSON.stringify(data.forms));
        setForms(data.forms);
        setValue("");
      } else {
        setError(data.error || "That password doesn't match. Check with your supervisor and try again.");
      }
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setChecking(false);
    }
  };

  if (forms) return children(forms);

  return (
    <div className="emp-gate">
      <style>{`
        .emp-gate {
          position: relative;
          overflow: hidden;
          min-height: calc(100vh - var(--dh-header-h));
          display: grid;
          place-items: center;
          padding: clamp(48px, 8vw, 96px) var(--dh-gutter);
          background:
            var(--dh-paper);
        }
        .emp-gate-card {
          position: relative;
          width: 100%;
          max-width: 440px;
          padding: clamp(30px, 5vw, 44px);
          border: 1px solid var(--dh-line);
          border-radius: var(--dh-radius-lg);
          background: #fff;
          text-align: center;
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
          font-size: 1.85rem;
          font-weight: 700;
          letter-spacing: -0.026em;
          color: var(--dh-ink);
        }
        .emp-gate-card > p { margin: 0 0 28px; font-size: 15px; line-height: 1.65; color: var(--dh-ink-2); }
        .emp-gate-card form { text-align: left; }
        .emp-gate-label { display: block; margin-bottom: 8px; font-size: 13.5px; font-weight: 600; color: var(--dh-ink); }
        .emp-gate-field { position: relative; }
        .emp-gate-field input {
          width: 100%;
          min-height: 52px;
          padding: 13px 52px 13px 16px;
          border: 1px solid var(--dh-line-strong);
          border-radius: var(--dh-radius);
          background: #fff;
          font-family: var(--dh-font-sans);
          font-size: 15.5px;
          color: var(--dh-ink);
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .emp-gate-field input:focus { outline: none; border-color: var(--dh-brand); box-shadow: 0 0 0 4px rgba(11, 64, 119, 0.12); }
        .emp-gate-toggle {
          position: absolute;
          right: 6px;
          top: 50%;
          transform: translateY(-50%);
          width: 40px;
          height: 40px;
          display: grid;
          place-items: center;
          border: 0;
          border-radius: 10px;
          background: transparent;
          color: var(--dh-muted);
          cursor: pointer;
        }
        .emp-gate-toggle:hover { background: var(--dh-sky-50); color: var(--dh-brand); }
        .emp-gate-error {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          margin-top: 12px;
          padding: 12px 14px;
          border-radius: 12px;
          background: var(--dh-crisis-50);
          font-size: 13.5px;
          line-height: 1.5;
          color: #9b1c14;
        }
        .emp-gate-error svg { flex-shrink: 0; margin-top: 1px; }
        .emp-gate-submit {
          width: 100%;
          min-height: 52px;
          margin-top: 18px;
          border: 0;
          border-radius: var(--dh-radius);
          background: var(--dh-brand);
          font-family: var(--dh-font-sans);
          font-size: 15px;
          font-weight: 600;
          color: #fff;
          cursor: pointer;
          
          transition: background-color 0.25s, transform 0.25s var(--dh-ease);
        }
        .emp-gate-submit:hover { background: var(--dh-brand-700); transform: translateY(-1px); }
        .emp-gate-note { margin: 22px 0 0; font-size: 13px; color: var(--dh-muted); }
      `}</style>

      <div className="emp-gate-card">
        <div className="emp-gate-icon">
          <Lock size={22} />
        </div>

        <h1>Employee access</h1>
        <p>This area is for Dove Health staff. Enter the shared password to continue.</p>

        <form onSubmit={handleSubmit}>
          <label className="emp-gate-label" htmlFor="employee-password">
            Password
          </label>

          <div className="emp-gate-field">
            <input
              id="employee-password"
              type={show ? "text" : "password"}
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (error) setError("");
              }}
              placeholder="Enter password"
              autoComplete="current-password"
              autoFocus
            />
            <button
              type="button"
              className="emp-gate-toggle"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? "Hide password" : "Show password"}
            >
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {error && (
            <div className="emp-gate-error" role="alert">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" className="emp-gate-submit" disabled={checking} aria-busy={checking}>
            {checking ? "Checking…" : "Unlock"}
          </button>
        </form>

        <p className="emp-gate-note">
          Access stays unlocked until you close this browser tab.
        </p>
      </div>
    </div>
  );
}
