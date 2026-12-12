import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ArrowLeft, CalendarClock, Check, CheckCircle2, LifeBuoy, LockKeyhole } from "lucide-react";
import PageHero from "../ui/PageHero";
import { employeeApi, formatCalendarDate, formatInstant } from "./employeeApi";

const answered = (v) => (Array.isArray(v) ? v.length > 0 : typeof v === "string" ? v.trim() !== "" : v !== undefined && v !== null);

const CSS = `
  /* Sticks under the portal's sticky header (its height is --ep-sticky-top). */
  .esv-progress { position: sticky; top: var(--ep-sticky-top, 76px); z-index: 20; border-bottom: 1px solid var(--dh-line); background: rgba(255, 255, 255, 0.94); backdrop-filter: blur(10px); }
  .esv-progress-inner { display: flex; align-items: center; gap: 14px; padding-block: 10px; }
  .esv-progress-bar { flex: 1; height: 6px; overflow: hidden; border-radius: 999px; background: var(--dh-line); }
  .esv-progress-bar > div { height: 100%; border-radius: inherit; background: var(--dh-brand); transition: width 0.5s var(--dh-ease-out); }
  .esv-progress-label { font-size: 13px; font-weight: 600; color: var(--dh-muted); white-space: nowrap; }
  .esv-embedded .esv-progress { margin: 0 0 20px; border: 1px solid var(--dh-line); border-radius: var(--dh-radius); }
  .esv-embedded .esv-progress-inner { padding-inline: 14px; }
  .esv-embedded .esv-state { max-width: none; margin: 0; box-shadow: var(--dh-shadow-xs); }
  .esv-embedded .esv-state h2 { font-size: clamp(1.4rem, 1.2rem + 0.8vw, 1.8rem); }

  .esv-back { display: inline-flex; align-items: center; gap: 8px; margin-bottom: 28px; font-size: 14.5px; font-weight: 600; color: var(--dh-brand); text-decoration: none; }
  .esv-back:hover { text-decoration: underline; text-underline-offset: 4px; }
  .esv-verified { display: inline-flex; align-items: center; gap: 8px; margin: 0 0 28px; padding: 8px 14px; border-radius: 999px; background: var(--dh-sky-50); font-size: 13.5px; font-weight: 600; color: var(--dh-brand); }

  .esv-q { margin: 0 0 18px; padding: clamp(20px, 3vw, 30px); border: 1px solid var(--dh-line); border-radius: var(--dh-radius-lg); background: #fff; transition: border-color 0.3s; }
  .esv-q.is-answered { border-color: #bfe0cc; }
  .esv-q.has-error { border-color: rgba(180, 35, 24, 0.5); }
  .esv-q legend { display: contents; }
  .esv-q-cat { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; font-size: 12.5px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--dh-dove); }
  .esv-q-num { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: var(--dh-brand); font-size: 12px; letter-spacing: 0; color: #fff; transition: background-color 0.3s; }
  .esv-q.is-answered .esv-q-num { background: var(--dh-success); }
  .esv-q-prompt { margin: 0; font-size: clamp(1.05rem, 1rem + 0.3vw, 1.2rem); font-weight: 600; line-height: 1.45; color: var(--dh-ink); }
  .esv-q-prompt .req { color: var(--dh-crisis); }
  .esv-q-prompt .opt { margin-left: 8px; font-size: 12.5px; font-weight: 500; color: var(--dh-muted); }
  .esv-q-help { margin: 6px 0 0; font-size: 14px; color: var(--dh-muted); }
  .esv-q-body { margin-top: 18px; }

  .esv-rating { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; }
  .esv-opt { position: relative; }
  .esv-opt input { position: absolute; opacity: 0; width: 1px; height: 1px; }
  .esv-rate {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
    min-height: 64px; padding: 8px 4px; border: 1px solid var(--dh-line-strong); border-radius: var(--dh-radius);
    background: #fff; cursor: pointer; text-align: center; transition: border-color 0.2s, background-color 0.2s, color 0.2s, transform 0.2s var(--dh-ease-out);
  }
  .esv-rate strong { font-size: 20px; color: var(--dh-ink); }
  .esv-rate small { font-size: 11.5px; line-height: 1.25; color: var(--dh-muted); }
  .esv-rate:hover { border-color: var(--dh-brand); }
  .esv-opt input:checked + .esv-rate { border-color: var(--dh-brand); background: var(--dh-brand); transform: translateY(-1px); }
  .esv-opt input:checked + .esv-rate strong, .esv-opt input:checked + .esv-rate small { color: #fff; }
  .esv-opt input:focus-visible + .esv-rate, .esv-opt input:focus-visible + .esv-choice { outline: 2px solid var(--dh-brand); outline-offset: 2px; }
  .esv-scale-ends { display: flex; justify-content: space-between; margin-top: 8px; font-size: 12.5px; color: var(--dh-muted); }
  @media (max-width: 520px) { .esv-rate small { display: none; } .esv-rate { min-height: 52px; } }

  .esv-choices { display: grid; gap: 8px; }
  @media (min-width: 640px) { .esv-choices--multi { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  .esv-choice {
    display: flex; align-items: center; gap: 12px; min-height: 50px; padding: 10px 14px;
    border: 1px solid var(--dh-line-strong); border-radius: var(--dh-radius); background: #fff; cursor: pointer;
    font-size: 15px; color: var(--dh-ink-2); transition: border-color 0.2s, background-color 0.2s;
  }
  .esv-choice:hover { border-color: var(--dh-brand); }
  .esv-choice .box { display: grid; place-items: center; flex-shrink: 0; width: 20px; height: 20px; border: 1.5px solid var(--dh-line-strong); border-radius: 50%; color: #fff; transition: background-color 0.2s, border-color 0.2s; }
  .esv-choices--multi .esv-choice .box { border-radius: 5px; }
  .esv-opt input:checked + .esv-choice { border-color: var(--dh-brand); background: var(--dh-sky-50); color: var(--dh-ink); font-weight: 600; }
  .esv-opt input:checked + .esv-choice .box { border-color: var(--dh-brand); background: var(--dh-brand); }

  .esv-field-error { display: flex; align-items: center; gap: 6px; margin: 12px 0 0; font-size: 13.5px; font-weight: 500; color: var(--dh-crisis); }

  .esv-panel { margin: 0 0 18px; padding: clamp(20px, 3vw, 28px); border: 1px solid var(--dh-line); border-radius: var(--dh-radius-lg); background: #fff; }
  .esv-panel.has-error { border-color: rgba(180, 35, 24, 0.5); }
  .esv-panel label.title { display: block; margin-bottom: 10px; font-size: 1.05rem; font-weight: 600; color: var(--dh-ink); }
  .esv-notice { display: flex; gap: 10px; margin: 0 0 18px; padding: 14px 16px; border-radius: var(--dh-radius); background: var(--dh-paper); font-size: 14px; line-height: 1.6; color: var(--dh-ink-2); }
  .esv-notice svg { flex-shrink: 0; margin-top: 2px; color: var(--dh-dove); }
  .esv-privacy { margin: 0 0 14px; font-size: 14px; line-height: 1.65; color: var(--dh-ink-2); }
  .esv-consent { display: flex; align-items: flex-start; gap: 10px; font-size: 15px; font-weight: 500; color: var(--dh-ink); cursor: pointer; }
  .esv-consent input { width: 20px; height: 20px; margin-top: 1px; accent-color: var(--dh-brand); }
  .esv-submit { width: 100%; min-height: 56px; font-size: 16px; }
  .esv-submit-note { margin: 12px 0 0; text-align: center; font-size: 13px; color: var(--dh-muted); }
  .esv-alert { display: flex; align-items: flex-start; gap: 10px; margin: 0 0 18px; padding: 14px 16px; border-radius: var(--dh-radius); background: var(--dh-crisis-50); font-size: 14.5px; color: #9b1c14; }
  .esv-alert svg { flex-shrink: 0; margin-top: 2px; }

  .esv-state { max-width: 620px; margin: 0 auto; padding: clamp(32px, 5vw, 52px); border: 1px solid var(--dh-line); border-radius: var(--dh-radius-lg); background: #fff; text-align: center; animation: dh-rise 0.8s var(--dh-ease-out) both; }
  .esv-state-icon { display: grid; place-items: center; width: 64px; height: 64px; margin: 0 auto 22px; border-radius: 50%; background: var(--dh-brand); color: #fff; }
  .esv-state-icon--ok { background: var(--dh-success); }
  .esv-state h2 { margin-bottom: 12px; }
  .esv-state p { margin: 0 0 12px; font-size: 16px; line-height: 1.65; color: var(--dh-ink-2); }
  .esv-state .next { margin: 18px 0 26px; padding: 14px 16px; border-radius: var(--dh-radius); background: var(--dh-paper); color: var(--dh-ink); }
  @media (prefers-reduced-motion: reduce) { .esv-state { animation: none; } .esv-progress-bar > div, .esv-rate { transition: none; } }
`;

function Question({ q, index, value, onChange, error }) {
  const id = `esv-q-${q.id}`;
  const isAnswered = answered(value);
  return (
    <fieldset id={id} className={`esv-q${isAnswered ? " is-answered" : ""}${error ? " has-error" : ""}`} aria-describedby={error ? `${id}-err` : undefined}>
      <legend>
        <span className="esv-q-cat">
          <span className="esv-q-num" aria-hidden="true">{isAnswered ? <Check size={14} strokeWidth={3} /> : index}</span>
          {q.category}
        </span>
        <p className="esv-q-prompt">
          {q.prompt}
          {q.required ? <span className="req" aria-label="required"> *</span> : <span className="opt">Optional</span>}
        </p>
      </legend>
      {q.helpText && <p className="esv-q-help">{q.helpText}</p>}

      <div className="esv-q-body">
        {q.type === "rating" && (
          <>
            <div className="esv-rating" role="radiogroup" aria-label={q.prompt}>
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className="esv-opt">
                  <input type="radio" name={id} value={n} checked={value === n} onChange={() => onChange(n)} aria-label={`${n} — ${q.ratingLabels?.[n - 1] || ""}`} />
                  <span className="esv-rate">
                    <strong>{n}</strong>
                    <small>{q.ratingLabels?.[n - 1]}</small>
                  </span>
                </label>
              ))}
            </div>
            <div className="esv-scale-ends" aria-hidden="true">
              <span>1 · {q.ratingLabels?.[0]}</span>
              <span>5 · {q.ratingLabels?.[4]}</span>
            </div>
          </>
        )}
        {(q.type === "single_choice" || q.type === "multi_choice") && (
          <div className={`esv-choices${q.type === "multi_choice" ? " esv-choices--multi" : ""}`} role={q.type === "single_choice" ? "radiogroup" : "group"} aria-label={q.prompt}>
            {q.options.map((o) => {
              const multi = q.type === "multi_choice";
              const checked = multi ? (value || []).includes(o.value) : value === o.value;
              return (
                <label key={o.value} className="esv-opt">
                  <input
                    type={multi ? "checkbox" : "radio"}
                    name={id}
                    value={o.value}
                    checked={checked}
                    onChange={() => (multi ? onChange(checked ? (value || []).filter((v) => v !== o.value) : [...(value || []), o.value]) : onChange(o.value))}
                  />
                  <span className="esv-choice">
                    <span className="box" aria-hidden="true">{checked && <Check size={13} strokeWidth={3} />}</span>
                    {o.label}
                  </span>
                </label>
              );
            })}
          </div>
        )}
        {q.type === "text" && <textarea className="dh-input" rows={4} maxLength={2000} value={value || ""} onChange={(e) => onChange(e.target.value)} aria-label={q.prompt} />}
      </div>

      {error && (
        <p id={`${id}-err`} className="esv-field-error" role="alert">
          <AlertCircle size={14} aria-hidden="true" />
          {error}
        </p>
      )}
    </fieldset>
  );
}

const DEFAULT_BACK = { to: "/", label: "Back to the employee portal" };

/**
 * A survey opened inside the employee portal (/survey, or /survey/:key for other forms).
 * embedded: shown inside the portal's Feedback section (no page hero of its own).
 * backTo: { to, label } for the back link, or null for none. onSubmitted: called after a
 * successful submission (e.g. to refresh the history).
 */
export default function EmployeeSurvey({ formKey, onSessionEnded, embedded = false, backTo = DEFAULT_BACK, onSubmitted }) {
  const back = backTo ? (
    <Link to={backTo.to} className="esv-back">
      <ArrowLeft size={16} aria-hidden="true" /> {backTo.label}
    </Link>
  ) : null;
  const [load, setLoad] = useState({ loading: true, error: null, data: null });
  const [answers, setAnswers] = useState({});
  const [comment, setComment] = useState("");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState({ answers: {} });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [done, setDone] = useState(null);

  const fetchForm = useCallback(async () => {
    setLoad({ loading: true, error: null, data: null });
    try {
      const data = await employeeApi(`/forms/${encodeURIComponent(formKey)}`);
      setLoad({ loading: false, error: null, data });
      document.title = `${data.form.name} · Dove Health`;
    } catch (error) {
      if (error.status === 401 || error.data?.code === "EMPLOYEE_DISABLED") return onSessionEnded(error.data?.code);
      setLoad({ loading: false, error, data: null });
    }
  }, [formKey, onSessionEnded]);

  useEffect(() => {
    fetchForm();
  }, [fetchForm]);

  const questions = useMemo(() => load.data?.questions || [], [load.data]);
  const required = questions.filter((q) => q.required);
  const answeredCount = required.filter((q) => answered(answers[q.id])).length;
  const progress = required.length ? Math.round((answeredCount / required.length) * 100) : 0;

  function setAnswer(id, value) {
    setAnswers((a) => ({ ...a, [id]: value }));
    if (errors.answers?.[id]) setErrors((e) => ({ ...e, answers: { ...e.answers, [id]: undefined } }));
  }

  function focusFirst(e) {
    const q = questions.find((x) => e.answers?.[x.id]);
    const el = document.getElementById(q ? `esv-q-${q.id}` : e.consent ? "esv-consent" : "");
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    (el.querySelector("input,textarea") || el).focus({ preventScroll: true });
  }

  async function onSubmit(ev) {
    ev.preventDefault();
    setSubmitError(null);
    const e = { answers: {} };
    for (const q of required) if (!answered(answers[q.id])) e.answers[q.id] = "Please answer this question.";
    if (!consent) e.consent = "Please confirm you have read the privacy notice.";
    setErrors(e);
    if (Object.keys(e.answers).length || e.consent) return focusFirst(e);
    setSubmitting(true);
    try {
      const res = await employeeApi(`/forms/${encodeURIComponent(formKey)}/submissions`, {
        method: "POST",
        body: { answers: Object.fromEntries(Object.entries(answers).filter(([, v]) => answered(v))), comment, consent: true },
      });
      setDone(res);
      onSubmitted?.(res);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      if (err.status === 401 || err.data?.code === "EMPLOYEE_DISABLED") return onSessionEnded(err.data?.code);
      if (err.errors?.answers) {
        const mapped = { answers: err.errors.answers, consent: err.errors.consent };
        setErrors(mapped);
        focusFirst(mapped);
      }
      setSubmitError(err);
    } finally {
      setSubmitting(false);
    }
  }

  const form = load.data?.form;
  const hero = (
    <PageHero breadcrumb={`Dove Health > Employee > ${form?.name || "Survey"}`} title={form?.name || "Employee survey"}>
      {form?.description || undefined}
    </PageHero>
  );
  const wrap = (children) =>
    embedded ? (
      <div className="employee-survey esv-embedded">
        <style>{CSS}</style>
        {children}
      </div>
    ) : (
      <div className="employee-survey">
        <style>{CSS}</style>
        {hero}
        <section className="dh-section dh-section--tight dh-section--paper">
          <div className="dh-container dh-container--narrow">{children}</div>
        </section>
      </div>
    );

  if (load.loading) {
    return wrap(
      <p role="status" className="esv-privacy">
        Loading the survey…
      </p>
    );
  }
  if (load.error) {
    return wrap(
      <>
        {back}
        <p className="esv-alert" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          {load.error.message}
        </p>
      </>
    );
  }

  const { privacyNotice, sensitiveConcernsNotice, thankYouMessage, timeZone } = load.data;

  if (done) {
    return wrap(
      <div className="esv-state" role="status">
        <span className="esv-state-icon esv-state-icon--ok" aria-hidden="true">
          <CheckCircle2 size={30} />
        </span>
        <h2 className="dh-h2">Thank you. Your survey was received.</h2>
        <p>{done.thankYouMessage || thankYouMessage}</p>
        {done.form?.nextEligibleDate && (
          <p className="next">
            You can submit the {form.name} again from <strong>{formatCalendarDate(done.form.nextEligibleDate)}</strong>.
          </p>
        )}
        {back}
      </div>
    );
  }

  if (form.status !== "available") {
    const titles = { cooldown: "You've already submitted this survey", completed: "You've completed this survey", not_open: "This survey isn't open yet", closed: "This survey has closed" };
    return wrap(
      <div className="esv-state">
        <span className="esv-state-icon" aria-hidden="true">
          <CalendarClock size={30} />
        </span>
        <h2 className="dh-h2">{titles[form.status] || "This survey isn't available"}</h2>
        {form.status === "cooldown" && (
          <p>
            Thank you for your submission on {formatInstant(form.lastSubmittedAt, timeZone)}. It opens again on{" "}
            <strong>{formatCalendarDate(form.nextEligibleDate)}</strong> — in {form.daysUntilEligible} {form.daysUntilEligible === 1 ? "day" : "days"}.
          </p>
        )}
        {back}
      </div>
    );
  }

  const progressBar = (
    <div className="esv-progress">
      <div className={`${embedded ? "" : "dh-container dh-container--narrow "}esv-progress-inner`}>
        <div className="esv-progress-bar" role="progressbar" aria-label="Required questions answered" aria-valuemin={0} aria-valuemax={required.length} aria-valuenow={answeredCount}>
          <div style={{ width: `${progress}%` }} />
        </div>
        <span className="esv-progress-label">
          {answeredCount} of {required.length} answered
        </span>
      </div>
    </div>
  );
  const content = (
    <>
      {back}
      {embedded && progressBar}
      <p className="esv-verified">
        <LockKeyhole size={14} aria-hidden="true" /> Submitted with your verified Dove Health account
      </p>
      <form onSubmit={onSubmit} noValidate>
        {questions.map((q, i) => (
          <Question key={q.id} q={q} index={i + 1} value={answers[q.id]} onChange={(v) => setAnswer(q.id, v)} error={errors.answers?.[q.id]} />
        ))}

        <div className="esv-panel">
          <label className="title" htmlFor="esv-comment">
            Anything else you'd like to share? <span className="esv-q-help">(optional)</span>
          </label>
          <textarea id="esv-comment" className="dh-input" rows={4} maxLength={load.data.commentMaxLength || 3000} value={comment} onChange={(e) => setComment(e.target.value)} />
        </div>

        {sensitiveConcernsNotice && (
          <p className="esv-notice">
            <LifeBuoy size={17} aria-hidden="true" />
            <span>{sensitiveConcernsNotice}</span>
          </p>
        )}

        <div id="esv-consent" className={`esv-panel${errors.consent ? " has-error" : ""}`}>
          {privacyNotice && <p className="esv-privacy">{privacyNotice}</p>}
          <label className="esv-consent">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            I have read the privacy notice.
          </label>
          {errors.consent && (
            <p className="esv-field-error" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              {errors.consent}
            </p>
          )}
        </div>

        {submitError && !Object.keys(submitError.errors || {}).length && (
          <p className="esv-alert" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            {submitError.message}
          </p>
        )}

        <button type="submit" className="dh-btn dh-btn--primary esv-submit" disabled={submitting} aria-busy={submitting}>
          {submitting ? "Sending…" : "Submit survey"}
        </button>
        <p className="esv-submit-note">
          {form.recurrence === "once" ? "This survey can be submitted once." : `You can submit this survey once every ${form.cooldownDays} days.`}
        </p>
      </form>
    </>
  );

  if (embedded) {
    return (
      <div className="employee-survey esv-embedded">
        <style>{CSS}</style>
        {content}
      </div>
    );
  }
  return (
    <div className="employee-survey">
      <style>{CSS}</style>
      {hero}
      {progressBar}
      <section className="dh-section dh-section--tight dh-section--paper">
        <div className="dh-container dh-container--narrow">{content}</div>
      </section>
    </div>
  );
}
