import { Link } from "react-router-dom";
import { AlertCircle, CalendarClock, CheckCircle2, History, Lock, Sparkles } from "lucide-react";
import { formatCalendarDate, formatInstant } from "./employeeApi";

const STATUS = {
  available: { label: "Available now", tone: "ok", icon: Sparkles },
  cooldown: { label: "Submitted", tone: "wait", icon: CalendarClock },
  completed: { label: "Completed", tone: "done", icon: CheckCircle2 },
  not_open: { label: "Not open yet", tone: "off", icon: CalendarClock },
  closed: { label: "Closed", tone: "off", icon: Lock },
  inactive: { label: "Not available", tone: "off", icon: Lock },
};

const CSS = `
  .emp-side { display: grid; gap: 16px; }
  .emp-panel { padding: 18px 20px; border: 1px solid var(--dh-line); border-radius: var(--dh-radius-lg); background: #fff; box-shadow: var(--dh-shadow-xs); }
  .emp-panel h2 { display: flex; align-items: center; gap: 8px; margin: 0 0 4px; font-size: 1rem; font-weight: 600; color: var(--dh-ink); }
  .emp-panel h2 svg { color: var(--dh-dove); }
  .emp-panel > p { margin: 0 0 12px; font-size: 13.5px; color: var(--dh-muted); }

  .emp-status-list { margin: 0; padding: 0; list-style: none; }
  .emp-status-item { padding: 14px 0; border-top: 1px solid var(--dh-line); }
  .emp-status-item:first-child { border-top: 0; padding-top: 6px; }
  .emp-status-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 10px; }
  .emp-status-top strong { font-size: 14.5px; color: var(--dh-ink); }
  .emp-chip { display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px; border-radius: 999px; font-size: 12px; font-weight: 600; }
  .emp-chip--ok { background: var(--dh-success-50); color: var(--dh-success); }
  .emp-chip--wait { background: #fbf3e1; color: #7a5200; }
  .emp-chip--done { background: var(--dh-sky-50); color: var(--dh-brand); }
  .emp-chip--off { background: var(--dh-paper-2); color: var(--dh-ink-2); }

  .emp-wait { margin-top: 12px; padding: 12px 14px; border-radius: var(--dh-radius); background: var(--dh-paper); }
  .emp-wait strong { display: block; font-size: 13.5px; color: var(--dh-ink); }
  .emp-wait span { display: block; margin-top: 2px; font-size: 13px; color: var(--dh-muted); }
  .emp-wait-bar { height: 5px; margin-top: 10px; overflow: hidden; border-radius: 999px; background: var(--dh-line); }
  .emp-wait-bar > div { height: 100%; border-radius: inherit; background: var(--dh-brand); }

  .emp-meta { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin: 12px 0 0; font-size: 13px; }
  .emp-meta dt { color: var(--dh-muted); }
  .emp-meta dd { margin: 2px 0 0; font-weight: 600; color: var(--dh-ink); }
  .emp-open { display: inline-flex; margin-top: 12px; font-size: 14px; font-weight: 600; color: var(--dh-brand); }

  .emp-history { margin: 0; padding: 0; list-style: none; }
  .emp-history li { display: flex; align-items: flex-start; gap: 10px; padding: 11px 0; border-top: 1px solid var(--dh-line); font-size: 13.5px; }
  .emp-history li:first-child { border-top: 0; padding-top: 4px; }
  .emp-history li svg { flex-shrink: 0; margin-top: 2px; color: var(--dh-success); }
  .emp-history li strong { display: block; font-weight: 600; color: var(--dh-ink); }
  .emp-history li span { color: var(--dh-muted); }
  .emp-empty { margin: 0; font-size: 13.5px; color: var(--dh-muted); }

  .emp-skel { height: 120px; border-radius: var(--dh-radius-lg); background: var(--dh-paper-2); }
  .emp-error { display: flex; align-items: flex-start; gap: 10px; margin: 0; padding: 12px 14px; border-radius: var(--dh-radius); background: var(--dh-crisis-50); color: #9b1c14; font-size: 14px; }
  .emp-error svg { flex-shrink: 0; margin-top: 2px; }
  .emp-error button { margin-left: 6px; border: 0; background: none; font: inherit; font-weight: 600; color: inherit; text-decoration: underline; cursor: pointer; }
`;

const formPath = (key, defaultKey) => (key === defaultKey ? "/survey" : `/survey/${key}`);

function StatusItem({ form, timeZone, current, defaultKey }) {
  const s = STATUS[form.status] || STATUS.inactive;
  const Icon = s.icon;
  const done = form.status === "cooldown" ? Math.min(1, Math.max(0, (form.cooldownDays - form.daysUntilEligible) / form.cooldownDays)) : 0;
  return (
    <li className="emp-status-item">
      <div className="emp-status-top">
        <strong>{form.name}</strong>
        <span className={`emp-chip emp-chip--${s.tone}`}>
          <Icon size={12} aria-hidden="true" />
          {s.label}
        </span>
      </div>

      {form.status === "cooldown" && (
        <div className="emp-wait">
          <strong>Next submission: {formatCalendarDate(form.nextEligibleDate)}</strong>
          <span>
            Available again in {form.daysUntilEligible} {form.daysUntilEligible === 1 ? "day" : "days"}
          </span>
          <div
            className="emp-wait-bar"
            role="progressbar"
            aria-label={`${form.name}: days until it opens again`}
            aria-valuemin={0}
            aria-valuemax={form.cooldownDays}
            aria-valuenow={form.cooldownDays - form.daysUntilEligible}
          >
            <div style={{ width: `${Math.round(done * 100)}%` }} />
          </div>
        </div>
      )}

      <dl className="emp-meta">
        <div>
          <dt>How often</dt>
          <dd>{form.recurrence === "once" ? "Once" : `Every ${form.cooldownDays} days`}</dd>
        </div>
        <div>
          <dt>Last submitted</dt>
          <dd>{form.lastSubmittedAt ? formatInstant(form.lastSubmittedAt, timeZone) : "Not yet"}</dd>
        </div>
      </dl>

      {!current && form.status === "available" && (
        <Link to={formPath(form.key, defaultKey)} className="emp-open">
          Open this survey →
        </Link>
      )}
    </li>
  );
}

/**
 * The Feedback section's side panel: the signed-in employee's own survey status (next
 * eligible date, 15-day cooldown) and submission history. Data comes from GET /forms,
 * loaded by the Feedback page.
 */
export default function EmployeeSurveys({ data, error, onRetry, currentKey }) {
  if (error) {
    return (
      <div className="emp-side">
        <style>{CSS}</style>
        <p className="emp-error" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>
            {error.message}
            <button type="button" onClick={onRetry}>Try again</button>
          </span>
        </p>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="emp-side" role="status" aria-label="Loading your feedback status">
        <style>{CSS}</style>
        <div className="emp-skel" />
        <div className="emp-skel" />
      </div>
    );
  }
  return (
    <div className="emp-side">
      <style>{CSS}</style>
      <section className="emp-panel" aria-labelledby="emp-status-title">
        <h2 id="emp-status-title">
          <CalendarClock size={17} aria-hidden="true" />
          Your feedback status
        </h2>
        <p>Each survey can be submitted on its own schedule.</p>
        {data.forms.length === 0 ? (
          <p className="emp-empty">There are no surveys open for you right now.</p>
        ) : (
          <ul className="emp-status-list">
            {data.forms.map((f) => (
              <StatusItem key={f.key} form={f} timeZone={data.timeZone} current={f.key === currentKey} defaultKey={data.defaultForm} />
            ))}
          </ul>
        )}
      </section>

      <section className="emp-panel" aria-labelledby="emp-history-title">
        <h2 id="emp-history-title">
          <History size={17} aria-hidden="true" />
          Your submissions
        </h2>
        <p>Only you and authorised Dove Health administrators can see these.</p>
        {data.history.length === 0 ? (
          <p className="emp-empty">You haven't submitted a survey yet.</p>
        ) : (
          <ul className="emp-history">
            {data.history.map((h) => (
              <li key={h.id}>
                <CheckCircle2 size={16} aria-hidden="true" />
                <span>
                  <strong>{h.formName}</strong>
                  Submitted {formatInstant(h.submittedAt, data.timeZone, true)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
