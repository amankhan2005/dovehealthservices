import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, CalendarClock, CheckCircle2, ClipboardList, History, Lock, Sparkles } from "lucide-react";
import ArrowIcon from "../ui/ArrowIcon";
import { employeeApi, formatCalendarDate, formatInstant } from "./employeeApi";

const STATUS = {
  available: { label: "Available now", tone: "ok", icon: Sparkles },
  cooldown: { label: "Submitted", tone: "wait", icon: CalendarClock },
  completed: { label: "Completed", tone: "done", icon: CheckCircle2 },
  not_open: { label: "Not open yet", tone: "off", icon: CalendarClock },
  closed: { label: "Closed", tone: "off", icon: Lock },
  inactive: { label: "Not available", tone: "off", icon: Lock },
};

const CSS = `
  .emp-surveys-head { margin-bottom: 36px; }
  .emp-surveys-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 20px; margin: 0; padding: 0; list-style: none; }
  @media (min-width: 900px) { .emp-surveys-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

  .emp-survey {
    display: flex;
    flex-direction: column;
    padding: clamp(22px, 3vw, 32px);
    border: 1px solid var(--dh-line);
    border-radius: var(--dh-radius-lg);
    background: #fff;
    transition: box-shadow 0.35s var(--dh-ease-out), border-color 0.35s;
  }
  .emp-survey:hover { border-color: var(--dh-line-strong); box-shadow: 0 24px 48px -36px rgba(15, 37, 64, 0.45); }

  .emp-survey-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 18px; }
  .emp-survey-top > svg { color: var(--dh-dove); }
  .emp-chip { display: inline-flex; align-items: center; gap: 6px; padding: 5px 11px; border-radius: 999px; font-size: 12.5px; font-weight: 600; }
  .emp-chip--ok { background: var(--dh-success-50); color: var(--dh-success); }
  .emp-chip--wait { background: #fbf3e1; color: #7a5200; }
  .emp-chip--done { background: var(--dh-sky-50); color: var(--dh-brand); }
  .emp-chip--off { background: var(--dh-paper-2); color: var(--dh-ink-2); }

  .emp-survey h3 { font-size: 1.25rem; }
  .emp-survey > p { margin: 8px 0 0; font-size: 15px; line-height: 1.65; color: var(--dh-ink-2); }

  .emp-wait { margin-top: 18px; padding: 14px 16px; border-radius: var(--dh-radius); background: var(--dh-paper); }
  .emp-wait strong { display: block; font-size: 14.5px; color: var(--dh-ink); }
  .emp-wait span { display: block; margin-top: 2px; font-size: 13.5px; color: var(--dh-muted); }
  .emp-wait-bar { height: 6px; margin-top: 12px; overflow: hidden; border-radius: 999px; background: var(--dh-line); }
  .emp-wait-bar > div { height: 100%; border-radius: inherit; background: var(--dh-brand); }

  .emp-meta { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin: 18px 0 22px; font-size: 13.5px; }
  .emp-meta dt { color: var(--dh-muted); }
  .emp-meta dd { margin: 2px 0 0; font-weight: 600; color: var(--dh-ink); }

  .emp-survey .dh-btn { margin-top: auto; align-self: flex-start; min-height: 46px; }
  .emp-survey-later {
    margin-top: auto;
    align-self: flex-start;
    display: inline-flex;
    align-items: center;
    min-height: 46px;
    padding: 0 18px;
    border: 1px dashed var(--dh-line-strong);
    border-radius: var(--dh-radius);
    font-size: 14px;
    font-weight: 600;
    color: var(--dh-muted);
  }

  .emp-history { margin-top: 44px; }
  .emp-history h3 { display: flex; align-items: center; gap: 10px; font-size: 1.2rem; }
  .emp-history h3 svg { color: var(--dh-dove); }
  .emp-history > p { margin: 6px 0 16px; font-size: 14.5px; color: var(--dh-muted); }
  .emp-history ul { margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--dh-line); }
  .emp-history li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 16px; padding: 15px 0; border-bottom: 1px solid var(--dh-line); }
  .emp-history li span:first-child { display: inline-flex; align-items: center; gap: 10px; font-weight: 600; color: var(--dh-ink); }
  .emp-history li span:first-child svg { color: var(--dh-success); }
  .emp-history li span:last-child { font-size: 13.5px; color: var(--dh-muted); }
  .emp-history-empty { padding: 16px 0; border-top: 1px solid var(--dh-line); font-size: 14.5px; color: var(--dh-muted); }

  .emp-loading { display: grid; gap: 20px; }
  @media (min-width: 900px) { .emp-loading { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  .emp-loading div { height: 220px; border-radius: var(--dh-radius-lg); background: linear-gradient(90deg, var(--dh-paper-2), #f7f5f0, var(--dh-paper-2)); background-size: 200% 100%; animation: emp-shimmer 1.4s linear infinite; }
  @keyframes emp-shimmer { to { background-position: -200% 0; } }
  @media (prefers-reduced-motion: reduce) { .emp-loading div { animation: none; } }

  .emp-error { display: flex; align-items: flex-start; gap: 10px; padding: 14px 16px; border-radius: var(--dh-radius); background: var(--dh-crisis-50); color: #9b1c14; font-size: 14.5px; }
  .emp-error button { margin-left: 8px; border: 0; background: none; font: inherit; font-weight: 600; color: inherit; text-decoration: underline; cursor: pointer; }
`;

function SurveyCard({ form, timeZone }) {
  const s = STATUS[form.status] || STATUS.inactive;
  const Icon = s.icon;
  const done = form.status === "cooldown" ? Math.min(1, Math.max(0, (form.cooldownDays - form.daysUntilEligible) / form.cooldownDays)) : 0;
  return (
    <li className="emp-survey">
      <div className="emp-survey-top">
        <ClipboardList size={24} strokeWidth={1.6} aria-hidden="true" />
        <span className={`emp-chip emp-chip--${s.tone}`}>
          <Icon size={13} aria-hidden="true" />
          {s.label}
        </span>
      </div>
      <h3 className="dh-h3">{form.name}</h3>
      {form.description && <p>{form.description}</p>}

      {form.status === "cooldown" && (
        <div className="emp-wait">
          <strong>
            Next submission available in {form.daysUntilEligible} {form.daysUntilEligible === 1 ? "day" : "days"}
          </strong>
          <span>Opens again on {formatCalendarDate(form.nextEligibleDate)}</span>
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
          <dd>{form.recurrence === "once" ? "Once" : `Once every ${form.cooldownDays} days`}</dd>
        </div>
        <div>
          <dt>Last submitted</dt>
          <dd>{form.lastSubmittedAt ? formatInstant(form.lastSubmittedAt, timeZone) : "Not yet"}</dd>
        </div>
      </dl>

      {form.status === "available" ? (
        <Link to={form.key === "employee-feedback" ? "/survey" : `/survey/${form.key}`} className="dh-btn dh-btn--primary">
          {form.lastSubmittedAt ? "Submit again" : "Start survey"}
          <ArrowIcon />
        </Link>
      ) : (
        <span className="emp-survey-later">
          {form.status === "cooldown" ? `Available ${formatCalendarDate(form.nextEligibleDate, { weekday: false })}` : s.label}
        </span>
      )}
    </li>
  );
}

/** "Employee Surveys" on the employee portal's dashboard: the signed-in employee's own surveys and history. */
export default function EmployeeSurveys({ onSessionEnded }) {
  const [state, setState] = useState({ loading: true, error: null, forms: [], history: [], timeZone: null });

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await employeeApi("/forms");
      setState({ loading: false, error: null, forms: data.forms, history: data.history, timeZone: data.timeZone });
    } catch (error) {
      if (error.status === 401 || error.status === 403) return onSessionEnded(error.data?.code);
      setState((s) => ({ ...s, loading: false, error }));
    }
  }, [onSessionEnded]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section className="dh-section dh-section--tight" aria-labelledby="emp-surveys-title">
      <style>{CSS}</style>
      <div className="dh-container">
        <div className="dh-grid emp-surveys-head">
          <h2 id="emp-surveys-title" className="dh-h2 dh-col-5">Employee Surveys</h2>
          <p className="dh-lead dh-col-7">
            Staff surveys open right here. Each one can be submitted on its own schedule, and only you and
            authorised Dove Health administrators can see your submissions.
          </p>
        </div>

        {state.error ? (
          <p className="emp-error" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>
              {state.error.message}
              <button type="button" onClick={load}>Try again</button>
            </span>
          </p>
        ) : state.loading ? (
          <div className="emp-loading" role="status" aria-label="Loading your surveys">
            <div />
            <div />
          </div>
        ) : state.forms.length === 0 ? (
          <p className="emp-history-empty">There are no surveys open for you right now.</p>
        ) : (
          <ul className="emp-surveys-grid">
            {state.forms.map((f) => (
              <SurveyCard key={f.key} form={f} timeZone={state.timeZone} />
            ))}
          </ul>
        )}

        <div className="emp-history">
          <h3 className="dh-h3">
            <History size={20} aria-hidden="true" />
            Completed submissions
          </h3>
          <p>Your own submission history.</p>
          {!state.loading && state.history.length === 0 ? (
            <p className="emp-history-empty">You haven't submitted a survey yet.</p>
          ) : (
            <ul>
              {state.history.map((h) => (
                <li key={h.id}>
                  <span>
                    <CheckCircle2 size={17} aria-hidden="true" />
                    {h.formName}
                  </span>
                  <span>Submitted {formatInstant(h.submittedAt, state.timeZone, true)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
