import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { AlertTriangle, ArrowRight, Check, CheckCircle2, Clock, LifeBuoy, ListChecks, LockKeyhole, Mail, MessageSquareText, UserRound, UserX } from "lucide-react";
import { api } from "../lib/api";
import { Button, ErrorState, Notice, Skeleton } from "../components/ui";
import NotFound from "./NotFound";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Visual tone per survey: employee = Dove navy, client = warm terracotta. Both meet WCAG AA
// for white text on the selected states.
const TONES = {
  employee: {
    grad: "from-[#0b4077] to-[#1f5f9e]",
    soft: "bg-[#eef3f8]",
    text: "text-[#0b4077]",
    border: "border-[#0b4077]",
    hover: "hover:border-[#1f5f9e]",
    hero: "from-[#e8f0f9] via-[#f5f8fc] to-white",
    blobA: "bg-[#9ec2e6]/50",
    blobB: "bg-[#c7d7f5]/60",
  },
  client: {
    grad: "from-[#8a3f1c] to-[#b4592c]",
    soft: "bg-[#fbf1ea]",
    text: "text-[#8a3f1c]",
    border: "border-[#b4592c]",
    hover: "hover:border-[#b4592c]",
    hero: "from-[#fbefe6] via-[#fdf8f4] to-white",
    blobA: "bg-[#f3c6a8]/55",
    blobB: "bg-[#f6dcc2]/60",
  },
};

// Fades a block in as it scrolls into view. Shows everything at once with reduced motion,
// without IntersectionObserver, or after a short fallback delay.
function useReveal() {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === "undefined" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setShown(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -6% 0px" }
    );
    io.observe(el);
    const fallback = setTimeout(() => setShown(true), 4000);
    return () => {
      io.disconnect();
      clearTimeout(fallback);
    };
  }, []);
  return [ref, shown];
}

// ---------------------------------------------------------------- inputs

function RatingScale({ question, value, onChange, error, tone }) {
  const labels = question.ratingLabels || ["1", "2", "3", "4", "5"];
  const name = `q-${question.id}`;
  return (
    <div>
      <div role="radiogroup" aria-labelledby={`${name}-label`} aria-describedby={error ? `${name}-err` : undefined} className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
        {[1, 2, 3, 4, 5].map((n) => {
          const selected = value === n;
          return (
            <label
              key={n}
              className={`group relative flex min-h-16 cursor-pointer flex-col items-center justify-center rounded-xl border px-1 py-3 text-center transition-all duration-200 sm:min-h-[100px] sm:px-2 ${
                selected
                  ? `anim-pop -translate-y-0.5 border-transparent bg-linear-to-br ${tone.grad} text-white shadow-lg`
                  : `border-line-strong bg-white text-ink hover:-translate-y-0.5 hover:shadow-md ${tone.hover}`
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
              <span className="text-[20px] font-semibold leading-none sm:text-[24px]">{n}</span>
              <span className={`mt-2 hidden text-[12.5px] leading-tight sm:block ${selected ? "text-white/90" : "text-muted"}`}>{labels[n - 1]}</span>
              <span className="pointer-events-none absolute inset-0 rounded-xl peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand" />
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
        <p className={`mt-1.5 text-[13px] font-medium sm:hidden ${tone.text}`} aria-hidden="true">
          You chose {value} — {labels[value - 1]}
        </p>
      ) : null}
    </div>
  );
}

function ChoiceGroup({ question, value, onChange, multiple, tone }) {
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
      className={`grid gap-2.5 ${question.options.length > 5 ? "sm:grid-cols-2" : ""}`}
    >
      {question.options.map((o) => {
        const checked = multiple ? selected.includes(o.value) : selected === o.value;
        return (
          <label
            key={o.value}
            className={`relative flex min-h-13 cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-[15px] transition-all duration-200 ${
              checked ? `${tone.border} ${tone.soft} text-ink shadow-sm` : `border-line-strong bg-white text-ink-2 hover:-translate-y-px hover:shadow-sm ${tone.hover}`
            }`}
          >
            <input
              type={multiple ? "checkbox" : "radio"}
              name={name}
              value={o.value}
              checked={checked}
              onChange={() => toggle(o.value)}
              className="peer sr-only"
            />
            <span
              className={`grid size-5 shrink-0 place-items-center border-2 transition-all duration-200 ${multiple ? "rounded-md" : "rounded-full"} ${
                checked ? `anim-pop border-transparent bg-linear-to-br ${tone.grad} text-white` : "border-line-strong bg-white"
              }`}
              aria-hidden="true"
            >
              {checked && (multiple ? <Check className="size-3.5" strokeWidth={3} /> : <span className="size-2 rounded-full bg-white" />)}
            </span>
            <span className={checked ? "font-semibold" : ""}>{o.label}</span>
            <span className="pointer-events-none absolute inset-0 rounded-xl peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand" />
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
        className="input min-h-28 resize-y rounded-xl leading-relaxed"
      />
      <p className="mt-1 text-right text-[12px] text-muted">
        {(value || "").length.toLocaleString()} / {max.toLocaleString()}
      </p>
    </div>
  );
}

function QuestionBlock({ question, index, value, onChange, error, tone, answered }) {
  const id = `q-${question.id}`;
  const [ref, shown] = useReveal();
  return (
    <fieldset
      ref={ref}
      id={`${id}-block`}
      className={`reveal ${shown ? "is-visible" : ""} m-0 min-w-0 rounded-2xl border bg-white p-5 shadow-[0_1px_2px_rgba(15,37,64,0.05)] transition-[border-color,box-shadow] duration-300 sm:p-7 ${
        error ? "anim-shake border-crisis/60" : answered ? "border-[#cfe3d8]" : "border-line"
      }`}
      key={error ? `${id}-err` : id}
    >
      <legend className="contents">
        <span className="mb-3 flex items-center gap-2.5">
          <span
            className={`grid size-7 place-items-center rounded-full text-[12.5px] font-semibold transition-all duration-300 ${
              answered ? "bg-success text-white" : `bg-linear-to-br ${tone.grad} text-white`
            }`}
            aria-hidden="true"
          >
            {answered ? <Check className="size-4" strokeWidth={3} /> : index}
          </span>
          <span className="eyebrow">
            {String(index).padStart(2, "0")} · {question.category}
          </span>
          {answered && <span className="sr-only">(answered)</span>}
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
      <div className="mt-5">
        {question.type === "rating" && <RatingScale question={question} value={value} onChange={onChange} error={error} tone={tone} />}
        {question.type === "single_choice" && <ChoiceGroup question={question} value={value} onChange={onChange} tone={tone} />}
        {question.type === "multi_choice" && <ChoiceGroup question={question} value={value} onChange={onChange} multiple tone={tone} />}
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

function StepHeading({ n, title, children, icon, tone }) {
  const Icon = icon;
  return (
    <div className="mb-5 flex items-start gap-3">
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl bg-linear-to-br text-white shadow-md ${tone.grad}`} aria-hidden="true">
        <Icon className="size-5" />
      </span>
      <div>
        <p className={`text-[12px] font-semibold uppercase tracking-[0.12em] ${tone.text}`}>Step {n} of 3</p>
        <h2 className="text-[19px] font-semibold tracking-[-0.01em] text-ink sm:text-[21px]">{title}</h2>
        {children && <p className="mt-0.5 text-[14px] text-muted">{children}</p>}
      </div>
    </div>
  );
}

function CenterCard({ icon, children }) {
  return (
    <div className="mx-auto max-w-2xl px-5 py-14 sm:px-8 sm:py-20">
      <div className="anim-fade-up rounded-3xl border border-line bg-white p-8 text-center shadow-[0_30px_60px_-40px_rgba(15,37,64,0.35)] sm:p-12">
        {icon}
        {children}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- page

function isAnswered(q, v) {
  if (v === undefined || v === null) return false;
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === "string") return v.trim() !== "";
  return true;
}

// fixedType: set by routes that always show one survey (/feedback → client).
export default function SurveyPage({ fixedType }) {
  const routeParams = useParams();
  const type = fixedType || routeParams.type;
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
  const tone = TONES[type] || TONES.employee;

  if (load.loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-5 px-5 py-16 sm:px-8" role="status" aria-label="Loading survey">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="mt-10 h-28 w-full rounded-2xl" />
        <Skeleton className="h-28 w-full rounded-2xl" />
      </div>
    );
  }

  if (load.error?.data?.code === "SURVEY_INACTIVE") {
    return (
      <CenterCard icon={<span className={`mx-auto mb-6 grid size-16 place-items-center rounded-2xl ${tone.soft} ${tone.text}`}><Clock className="size-8" aria-hidden="true" /></span>}>
        <div role="status">
          <span className="eyebrow">{type === "employee" ? "Employee survey" : "Share your feedback"}</span>
          <h1 className="h-display text-[2rem] sm:text-[2.4rem]">This survey isn't open right now.</h1>
          <p className="mt-4 text-[16.5px] leading-relaxed text-ink-2">Please check back later. Thank you for wanting to share your feedback with Dove Health.</p>
          <p className="mt-8 text-[14px] text-muted">
            Urgent concern? Call our office at (410) 988-2335. In crisis, call or text 988; in an emergency, call 911.
          </p>
        </div>
      </CenterCard>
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
      <div ref={topRef}>
        <CenterCard
          icon={
            <div className="relative mx-auto mb-8 grid size-24 place-items-center" aria-hidden="true">
              <span className={`check-ring absolute inset-0 rounded-full bg-linear-to-br ${tone.grad}`} />
              <span className={`relative grid size-24 place-items-center rounded-full bg-linear-to-br shadow-xl ${tone.grad}`}>
                <svg viewBox="0 0 24 24" className="size-12" fill="none" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                  <path className="check-draw" d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
            </div>
          }
        >
          <span className="eyebrow anim-fade-up" style={{ "--delay": "150ms" }}>Response received</span>
          <h1 className="h-display anim-fade-up text-[2.4rem] sm:text-[3rem]" style={{ "--delay": "220ms" }}>Thank you.</h1>
          <p className="anim-fade-up mx-auto mt-5 max-w-[46ch] text-[17px] leading-relaxed text-ink-2" style={{ "--delay": "300ms" }} role="status">
            {done.message}
          </p>
          {survey.sensitiveConcernsNotice && (
            <Notice tone="paper" icon={LifeBuoy} className="anim-fade-up mt-10 text-left" >
              {survey.sensitiveConcernsNotice}
            </Notice>
          )}
          <Link to="/survey" className="btn btn-secondary anim-fade-up mt-8 rounded-xl" style={{ "--delay": "420ms" }}>
            Back to Dove Health feedback
          </Link>
        </CenterCard>
      </div>
    );
  }

  if (invite && invite.status === "completed") {
    return (
      <CenterCard icon={<CheckCircle2 className="mx-auto mb-6 size-14 text-success" aria-hidden="true" />}>
        <h1 className="h-display text-[2rem]">You've already completed this survey.</h1>
        <p className="mt-4 text-[16px]">Thank you — we've received your response for this invitation. You'll receive a new invitation in the next feedback cycle.</p>
      </CenterCard>
    );
  }

  const progressText = !required.length ? "No required questions" : answeredRequired === required.length ? "All required questions answered" : `${answeredRequired} of ${required.length} required answered`;

  let index = 0;
  return (
    <>
      {/* Progress */}
      <div className="sticky top-0 z-20 border-b border-line/70 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-3xl items-center gap-4 px-5 py-3 sm:px-8">
          <div
            className="h-2 flex-1 overflow-hidden rounded-full bg-[#e9e5dc]"
            role="progressbar"
            aria-label="Required questions answered"
            aria-valuemin={0}
            aria-valuemax={required.length}
            aria-valuenow={answeredRequired}
          >
            <div className={`progress-fill h-full rounded-full bg-linear-to-r ${tone.grad}`} style={{ width: `${progress}%` }} />
          </div>
          <span className={`shrink-0 text-[12.5px] font-semibold tabular-nums ${progress === 100 ? "text-success" : "text-muted"}`}>
            {progress === 100 && <Check className="mr-1 inline size-3.5" strokeWidth={3} aria-hidden="true" />}
            {progressText}
          </span>
        </div>
      </div>

      <section className={`relative overflow-hidden bg-linear-to-b ${tone.hero}`}>
        <div className={`anim-float pointer-events-none absolute -right-20 -top-24 size-80 rounded-full blur-3xl ${tone.blobA}`} aria-hidden="true" />
        <div className={`anim-float pointer-events-none absolute -bottom-28 -left-16 size-72 rounded-full blur-3xl ${tone.blobB}`} style={{ animationDelay: "-4s" }} aria-hidden="true" />
        <div className="relative mx-auto max-w-3xl px-5 pb-14 pt-12 sm:px-8 sm:pt-16">
          {/* Clients never see internal labels such as "Client survey". */}
          <span className={`anim-fade-up mb-4 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-[12px] font-semibold uppercase tracking-[0.12em] shadow-sm ring-1 ring-black/5 ${tone.text}`}>
            {type === "employee" ? "Employee survey" : "Share your feedback"}
          </span>
          <h1 className="h-display anim-fade-up text-[2.3rem] sm:text-[3.1rem]" style={{ "--delay": "80ms" }}>{survey.title}</h1>
          {survey.intro && <p className="anim-fade-up mt-5 max-w-[60ch] text-[16.5px] leading-relaxed text-ink-2" style={{ "--delay": "160ms" }}>{survey.intro}</p>}
          <p className="anim-fade-up mt-7 flex flex-wrap items-center gap-2 text-[13px] text-ink-2" style={{ "--delay": "240ms" }}>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 shadow-sm ring-1 ring-black/5">
              <Clock className="size-4" aria-hidden="true" /> {questions.length} questions
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 shadow-sm ring-1 ring-black/5">
              <LockKeyhole className="size-4" aria-hidden="true" /> Contact details stored encrypted
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 shadow-sm ring-1 ring-black/5">
              <UserX className="size-4" aria-hidden="true" /> No account needed
            </span>
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
        {invite?.status === "valid" && !inviteMismatch && (
          <Notice tone="info" icon={Mail} className="anim-fade-up mb-8 rounded-xl">
            You're responding to a personal invitation{invite.recipient?.name ? ` for ${invite.recipient.name}` : ""}. We've filled in your details below.
          </Notice>
        )}
        {inviteToken && (invite?.status === "expired" || invite?.status === "invalid" || inviteMismatch) && (
          <Notice tone="warn" icon={AlertTriangle} className="anim-fade-up mb-8 rounded-xl">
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

          <fieldset className="anim-fade-up m-0 mb-12 rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(15,37,64,0.05)] sm:p-7" style={{ "--delay": "300ms" }}>
            <legend className="contents">
              <StepHeading n={1} title="About you" icon={UserRound} tone={tone}>Required so we can follow up if needed. Shown only to authorized staff.</StepHeading>
            </legend>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="f-name" className="field-label">
                  Full name <span className="text-crisis">*</span>
                </label>
                <input
                  id="f-name"
                  className="input rounded-xl"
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
                  className="input rounded-xl"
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

          <StepHeading n={2} title="Your feedback" icon={ListChecks} tone={tone}>Choose the answer that fits best. There are no right or wrong answers.</StepHeading>
          <div className="space-y-4">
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
                  answered={isAnswered(q, answers[q.id])}
                  tone={tone}
                />
              );
            })}
          </div>

          <div className="mt-12">
            <StepHeading n={3} title="Finish" icon={MessageSquareText} tone={tone}>Add anything else, then confirm and submit.</StepHeading>
            <div className="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(15,37,64,0.05)] sm:p-7">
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
                className="input mt-4 min-h-32 resize-y rounded-xl leading-relaxed"
              />
              <p className="mt-1 text-right text-[12px] text-muted">
                {form.comment.length.toLocaleString()} / {(survey.commentMaxLength || 3000).toLocaleString()}
              </p>
            </div>

            <section aria-labelledby="privacy-h" className={`mt-4 rounded-2xl border p-5 sm:p-7 ${errors.consent ? "anim-shake border-crisis/60 bg-crisis-50/40" : "border-line bg-paper"}`}>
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
              <label id="f-consent" className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border-t border-line pt-4 text-[14.5px] text-ink">
                <input
                  type="checkbox"
                  checked={form.consent}
                  onChange={(e) => {
                    setForm({ ...form, consent: e.target.checked });
                    if (errors.consent) setErrors((x) => ({ ...x, consent: undefined }));
                  }}
                  className="mt-0.5 size-5 shrink-0 accent-[#0b4077]"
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
          </div>

          {submitError && (
            <div className="anim-shake mt-6">
              <ErrorState error={submitError} compact />
            </div>
          )}

          <div className="mt-8 flex flex-col-reverse items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[13px] text-muted">
              Questions marked <span className="text-crisis">*</span> are required.
            </p>
            <Button
              type="submit"
              loading={submitting}
              className={`group min-h-13 rounded-xl border-0 bg-linear-to-r px-8 text-[15.5px] shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 active:scale-[0.98] ${tone.grad}`}
            >
              {submitting ? "Sending your feedback…" : (
                <>
                  Submit feedback <ArrowRight className="size-4.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}
