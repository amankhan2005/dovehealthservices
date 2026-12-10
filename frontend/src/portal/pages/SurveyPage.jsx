import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Clock, LifeBuoy, LockKeyhole, Mail } from "lucide-react";
import { api } from "../lib/api";
import { Button, ErrorState, Notice, Skeleton } from "../components/ui";
import NotFound from "./NotFound";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// ---------------------------------------------------------------- inputs

function RatingScale({ question, value, onChange, error }) {
  const labels = question.ratingLabels || ["1", "2", "3", "4", "5"];
  const name = `q-${question.id}`;
  return (
    <div>
      <div role="radiogroup" aria-labelledby={`${name}-label`} aria-describedby={error ? `${name}-err` : undefined} className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {[1, 2, 3, 4, 5].map((n) => {
          const selected = value === n;
          return (
            <label
              key={n}
              className={`group relative flex min-h-14 cursor-pointer flex-col items-center justify-center rounded-md border px-1 py-2.5 text-center transition-colors sm:min-h-[92px] sm:px-2 ${
                selected ? "border-brand bg-brand text-white" : "border-line-strong bg-white text-ink hover:border-brand hover:bg-mist"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={n}
                checked={selected}
                onChange={() => onChange(n)}
                className="peer sr-only"
                aria-label={`${n} — ${labels[n - 1]}`}
              />
              <span className="text-[19px] font-semibold leading-none sm:text-[22px]">{n}</span>
              <span className={`mt-2 hidden text-[12.5px] leading-tight sm:block ${selected ? "text-white/90" : "text-muted"}`}>{labels[n - 1]}</span>
              <span className="pointer-events-none absolute inset-0 rounded-md peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand" />
            </label>
          );
        })}
      </div>
      {/* Small screens: show the end-point labels and the current choice. */}
      <div className="mt-2 flex justify-between text-[12.5px] text-muted sm:hidden">
        <span>1 · {labels[0]}</span>
        <span>5 · {labels[4]}</span>
      </div>
      {value ? (
        <p className="mt-1.5 text-[13px] font-medium text-brand sm:hidden" aria-hidden="true">
          You chose {value} — {labels[value - 1]}
        </p>
      ) : null}
    </div>
  );
}

function ChoiceGroup({ question, value, onChange, multiple }) {
  const name = `q-${question.id}`;
  const selected = multiple ? value || [] : value;
  const toggle = (v) => {
    if (!multiple) return onChange(v);
    const set = new Set(selected);
    set.has(v) ? set.delete(v) : set.add(v);
    return onChange([...set]);
  };
  return (
    <div
      role={multiple ? "group" : "radiogroup"}
      aria-labelledby={`${name}-label`}
      className={`grid gap-2 ${question.options.length > 5 ? "sm:grid-cols-2" : ""}`}
    >
      {question.options.map((o) => {
        const checked = multiple ? selected.includes(o.value) : selected === o.value;
        return (
          <label
            key={o.value}
            className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-md border px-4 py-3 text-[15px] transition-colors ${
              checked ? "border-brand bg-mist text-ink" : "border-line-strong bg-white text-ink-2 hover:border-brand"
            }`}
          >
            <input
              type={multiple ? "checkbox" : "radio"}
              name={name}
              value={o.value}
              checked={checked}
              onChange={() => toggle(o.value)}
              className="size-4.5 shrink-0 accent-[#0b4077]"
            />
            <span className={checked ? "font-medium" : ""}>{o.label}</span>
          </label>
        );
      })}
    </div>
  );
}

function TextAnswer({ question, value, onChange, max = 2000 }) {
  return (
    <div>
      <textarea
        id={`q-${question.id}-input`}
        aria-labelledby={`q-${question.id}-label`}
        rows={4}
        maxLength={max}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        className="input min-h-28 resize-y leading-relaxed"
      />
      <p className="mt-1 text-right text-[12px] text-muted">
        {(value || "").length.toLocaleString()} / {max.toLocaleString()}
      </p>
    </div>
  );
}

function QuestionBlock({ question, index, value, onChange, error }) {
  const id = `q-${question.id}`;
  return (
    <fieldset id={`${id}-block`} className="m-0 min-w-0 border-0 border-t border-line p-0 pt-7 pb-8">
      <legend className="contents">
        <span className="eyebrow mb-2">
          {String(index).padStart(2, "0")} · {question.category}
        </span>
      </legend>
      <p id={`${id}-label`} className="text-[17.5px] font-semibold leading-snug text-ink sm:text-[19px]">
        {question.prompt}
        {question.required ? (
          <span className="text-crisis" aria-label="required">
            {" "}
            *
          </span>
        ) : (
          <span className="ml-2 align-middle text-[12.5px] font-medium text-muted">Optional</span>
        )}
      </p>
      {question.helpText && <p className="mt-1.5 text-[14px] text-muted">{question.helpText}</p>}
      <div className="mt-4">
        {question.type === "rating" && <RatingScale question={question} value={value} onChange={onChange} error={error} />}
        {question.type === "single_choice" && <ChoiceGroup question={question} value={value} onChange={onChange} />}
        {question.type === "multi_choice" && <ChoiceGroup question={question} value={value} onChange={onChange} multiple />}
        {question.type === "text" && <TextAnswer question={question} value={value} onChange={onChange} />}
      </div>
      {error && (
        <p id={`${id}-err`} className="field-error" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}

// ---------------------------------------------------------------- page

function isAnswered(q, v) {
  if (v === undefined || v === null) return false;
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === "string") return v.trim() !== "";
  return true;
}

export default function SurveyPage() {
  const { type } = useParams();
  const [params] = useSearchParams();
  const inviteToken = params.get("invite") || "";
  const valid = type === "employee" || type === "client";

  const [load, setLoad] = useState({ loading: true, error: null, survey: null, questions: [] });
  const [invite, setInvite] = useState(null);
  const [form, setForm] = useState({ name: "", email: "", comment: "", consent: false, website: "" });
  const [answers, setAnswers] = useState({});
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [done, setDone] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const topRef = useRef(null);

  useEffect(() => {
    if (!valid) return;
    let alive = true;
    setLoad((s) => ({ ...s, loading: true, error: null }));
    const tasks = [api.get(`/public/surveys/${type}`, { auth: false })];
    if (inviteToken) tasks.push(api.get(`/public/invitations/${encodeURIComponent(inviteToken)}`, { auth: false }).catch(() => ({ status: "invalid" })));
    Promise.all(tasks)
      .then(([s, inv]) => {
        if (!alive) return;
        setLoad({ loading: false, error: null, survey: s.survey, questions: s.questions });
        if (inv) {
          setInvite(inv);
          if (inv.status === "valid" && inv.recipient) setForm((f) => ({ ...f, name: inv.recipient.name, email: inv.recipient.email }));
        }
      })
      .catch((error) => alive && setLoad({ loading: false, error, survey: null, questions: [] }));
    return () => {
      alive = false;
    };
  }, [type, inviteToken, valid, attempt]);

  useEffect(() => {
    if (load.survey) document.title = `${load.survey.title} · Dove Health`;
  }, [load.survey]);

  const required = useMemo(() => load.questions.filter((q) => q.required), [load.questions]);
  const answeredRequired = required.filter((q) => isAnswered(q, answers[q.id])).length;
  const progress = required.length ? Math.round((answeredRequired / required.length) * 100) : 0;

  if (!valid) return <NotFound />;

  const inviteMismatch = invite?.status === "valid" && invite.surveyType !== type;

  function setAnswer(id, value) {
    setAnswers((a) => ({ ...a, [id]: value }));
    if (errors.answers?.[id]) setErrors((e) => ({ ...e, answers: { ...e.answers, [id]: undefined } }));
  }

  function validate() {
    const e = { answers: {} };
    if (form.name.trim().length < 2) e.name = "Please enter your full name.";
    if (!EMAIL_RE.test(form.email.trim())) e.email = "Please enter a valid email address.";
    if (!form.consent) e.consent = "Please confirm you have read the privacy notice.";
    for (const q of load.questions) {
      if (q.required && !isAnswered(q, answers[q.id])) e.answers[q.id] = "Please answer this question.";
    }
    return e;
  }

  function focusFirstError(e) {
    const firstQ = load.questions.find((q) => e.answers?.[q.id]);
    const target = e.name ? "f-name" : e.email ? "f-email" : firstQ ? `q-${firstQ.id}-block` : e.consent ? "f-consent" : null;
    if (target) {
      const el = document.getElementById(target);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      (el?.querySelector("input,textarea") || el)?.focus?.({ preventScroll: true });
    }
  }

  async function onSubmit(ev) {
    ev.preventDefault();
    setSubmitError(null);
    const e = validate();
    const hasErrors = e.name || e.email || e.consent || Object.keys(e.answers).length;
    setErrors(e);
    if (hasErrors) return focusFirstError(e);

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        comment: form.comment,
        consent: true,
        answers: Object.fromEntries(Object.entries(answers).filter(([, v]) => isAnswered(null, v))),
        website: form.website,
      };
      if (inviteToken && invite?.status === "valid") payload.inviteToken = inviteToken;
      const res = await api.post(`/public/surveys/${type}/responses`, payload, { auth: false });
      setDone({ message: res.thankYouMessage || load.survey.thankYouMessage });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const server = err.errors || {};
      if (Object.keys(server).length) {
        const mapped = { name: server.name, email: server.email, consent: server.consent, answers: server.answers || {} };
        setErrors(mapped);
        focusFirstError(mapped);
      }
      setSubmitError(err);
    } finally {
      setSubmitting(false);
    }
  }

  // ---------------- states
  if (load.loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-5 px-5 py-16 sm:px-8" role="status" aria-label="Loading survey">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="mt-10 h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (load.error?.data?.code === "SURVEY_INACTIVE") {
    return (
      <div className="mx-auto max-w-2xl px-5 py-16 sm:px-8 sm:py-24" role="status">
        <Clock className="mb-6 size-12 text-dove" aria-hidden="true" />
        <span className="eyebrow">{type === "employee" ? "Employee survey" : "Share your feedback"}</span>
        <h1 className="h-display text-[2rem] sm:text-[2.4rem]">This survey isn't open right now.</h1>
        <p className="mt-4 text-[16.5px] leading-relaxed text-ink-2">Please check back later. Thank you for wanting to share your feedback with Dove Health.</p>
        <p className="mt-8 text-[14px] text-muted">
          Urgent concern? Call our office at (410) 988-2335. In crisis, call or text 988; in an emergency, call 911.
        </p>
      </div>
    );
  }

  if (load.error) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8">
        <ErrorState error={load.error} onRetry={() => setAttempt((n) => n + 1)} />
      </div>
    );
  }

  const { survey, questions } = load;

  if (done) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-16 sm:px-8 sm:py-24" ref={topRef}>
        <CheckCircle2 className="mb-6 size-12 text-success" aria-hidden="true" />
        <span className="eyebrow">Response received</span>
        <h1 className="h-display text-[2.2rem] sm:text-[2.8rem]">Thank you.</h1>
        <p className="mt-5 text-[17px] leading-relaxed text-ink-2" role="status">
          {done.message}
        </p>
        {survey.sensitiveConcernsNotice && (
          <Notice tone="paper" icon={LifeBuoy} className="mt-10">
            {survey.sensitiveConcernsNotice}
          </Notice>
        )}
        <Link to="/survey" className="btn btn-secondary mt-8">
          Back to Dove Health feedback
        </Link>
      </div>
    );
  }

  if (invite && invite.status === "completed") {
    return (
      <div className="mx-auto max-w-2xl px-5 py-16 sm:px-8 sm:py-24">
        <CheckCircle2 className="mb-6 size-12 text-success" aria-hidden="true" />
        <h1 className="h-display text-[2rem]">You've already completed this survey.</h1>
        <p className="mt-4 text-[16px]">Thank you — we've received your response for this invitation. You'll receive a new invitation in the next feedback cycle.</p>
      </div>
    );
  }

  let index = 0;
  return (
    <>
      {/* Progress */}
      <div className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-4 px-5 py-2.5 sm:px-8">
          <div
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper-2"
            role="progressbar"
            aria-label="Required questions answered"
            aria-valuemin={0}
            aria-valuemax={required.length}
            aria-valuenow={answeredRequired}
          >
            <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${progress}%` }} />
          </div>
          <span className="shrink-0 text-[12.5px] font-medium tabular-nums text-muted">
            {answeredRequired} of {required.length} required
          </span>
        </div>
      </div>

      <section className="bg-paper">
        <div className="mx-auto max-w-3xl px-5 pb-12 pt-12 sm:px-8 sm:pt-16">
          {/* Clients never see internal labels such as "Client survey". */}
          <span className="eyebrow">{type === "employee" ? "Employee survey" : "Share your feedback"}</span>
          <h1 className="h-display text-[2.2rem] sm:text-[2.9rem]">{survey.title}</h1>
          {survey.intro && <p className="mt-5 max-w-[60ch] text-[16.5px] leading-relaxed text-ink-2">{survey.intro}</p>}
          <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13.5px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-4" aria-hidden="true" /> {questions.length} questions
            </span>
            <span className="inline-flex items-center gap-1.5">
              <LockKeyhole className="size-4" aria-hidden="true" /> Contact details stored encrypted
            </span>
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
        {invite?.status === "valid" && !inviteMismatch && (
          <Notice tone="info" icon={Mail} className="mb-8">
            You're responding to a personal invitation{invite.recipient?.name ? ` for ${invite.recipient.name}` : ""}. We've filled in your details below.
          </Notice>
        )}
        {inviteToken && (invite?.status === "expired" || invite?.status === "invalid" || inviteMismatch) && (
          <Notice tone="warn" icon={AlertTriangle} className="mb-8">
            {invite?.status === "expired"
              ? "This invitation link has expired."
              : inviteMismatch
                ? "This invitation is for a different survey."
                : "This invitation link isn't valid."}{" "}
            You can still share your feedback below.
          </Notice>
        )}

        <form onSubmit={onSubmit} noValidate>
            {/* Honeypot — hidden from people and assistive tech */}
            <div aria-hidden="true" className="absolute left-[-10000px] top-auto h-px w-px overflow-hidden">
              <label>
                Website
                <input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
              </label>
            </div>

            <fieldset className="m-0 border-0 p-0 pb-8">
              <legend className="mb-1 text-[19px] font-semibold text-ink">About you</legend>
              <p className="mb-5 text-[14px] text-muted">Required so we can follow up if needed. Shown only to authorized staff.</p>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="f-name" className="field-label">
                    Full name <span className="text-crisis">*</span>
                  </label>
                  <input
                    id="f-name"
                    className="input"
                    autoComplete="name"
                    maxLength={120}
                    value={form.name}
                    aria-invalid={errors.name ? true : undefined}
                    aria-describedby={errors.name ? "f-name-err" : undefined}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                  {errors.name && (
                    <p id="f-name-err" className="field-error">
                      {errors.name}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="f-email" className="field-label">
                    Email address <span className="text-crisis">*</span>
                  </label>
                  <input
                    id="f-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    className="input"
                    maxLength={254}
                    value={form.email}
                    aria-invalid={errors.email ? true : undefined}
                    aria-describedby={errors.email ? "f-email-err" : undefined}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                  {errors.email && (
                    <p id="f-email-err" className="field-error">
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>
            </fieldset>

            {questions.map((q) => {
              index += 1;
              return (
                <QuestionBlock
                  key={q.id}
                  question={q}
                  index={index}
                  value={answers[q.id]}
                  onChange={(v) => setAnswer(q.id, v)}
                  error={errors.answers?.[q.id]}
                />
              );
            })}

            <div className="border-t border-line pb-8 pt-7">
              <label htmlFor="f-comment" className="block text-[17.5px] font-semibold text-ink sm:text-[19px]">
                Anything else you'd like to share?
                <span className="ml-2 align-middle text-[12.5px] font-medium text-muted">Optional</span>
              </label>
              <p className="mt-1.5 text-[14px] text-muted">Please don't include medical or clinical details.</p>
              <textarea
                id="f-comment"
                rows={5}
                maxLength={survey.commentMaxLength || 3000}
                value={form.comment}
                onChange={(e) => setForm({ ...form, comment: e.target.value })}
                className="input mt-4 min-h-32 resize-y leading-relaxed"
              />
              <p className="mt-1 text-right text-[12px] text-muted">
                {form.comment.length.toLocaleString()} / {(survey.commentMaxLength || 3000).toLocaleString()}
              </p>
            </div>

            <section aria-labelledby="privacy-h" className="rounded-lg border border-line bg-paper p-5 sm:p-6">
              <h2 id="privacy-h" className="flex items-center gap-2 text-[15px] font-semibold text-ink">
                <LockKeyhole className="size-4.5 text-dove" aria-hidden="true" /> Privacy
              </h2>
              <p className="mt-2 text-[14px] leading-relaxed">{survey.privacyNotice}</p>
              {survey.sensitiveConcernsNotice && (
                <p className="mt-4 flex gap-2.5 border-t border-line pt-4 text-[14px] leading-relaxed">
                  <LifeBuoy className="mt-0.5 size-4.5 shrink-0 text-accent-ink" aria-hidden="true" />
                  <span>{survey.sensitiveConcernsNotice}</span>
                </p>
              )}
              <label id="f-consent" className="mt-5 flex cursor-pointer items-start gap-3 border-t border-line pt-4 text-[14.5px] text-ink">
                <input
                  type="checkbox"
                  checked={form.consent}
                  onChange={(e) => {
                    setForm({ ...form, consent: e.target.checked });
                    if (errors.consent) setErrors((x) => ({ ...x, consent: undefined }));
                  }}
                  className="mt-0.5 size-4.5 shrink-0 accent-[#0b4077]"
                  aria-invalid={errors.consent ? true : undefined}
                />
                <span>
                  I've read the privacy notice and understand how my feedback will be used.{" "}
                  <Link to="/survey/privacy" target="_blank" className="font-semibold text-brand underline underline-offset-4">
                    Full notice
                  </Link>
                </span>
              </label>
              {errors.consent && <p className="field-error">{errors.consent}</p>}
            </section>

            {submitError && (
              <div className="mt-6">
                <ErrorState error={submitError} compact />
              </div>
            )}

            <div className="mt-8 flex flex-col-reverse items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[13px] text-muted">
                Questions marked <span className="text-crisis">*</span> are required.
              </p>
              <Button type="submit" loading={submitting} className="min-h-12 px-8 text-[15.5px]">
                Submit feedback
              </Button>
            </div>
          </form>
      </div>
    </>
  );
}
