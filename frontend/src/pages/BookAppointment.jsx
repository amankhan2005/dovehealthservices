import { useMemo, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Phone } from "lucide-react";
import MathCaptcha from "../components/home/MathCaptcha.jsx";
import PageHero from "../components/ui/PageHero";
import { HONEYPOT_FIELD, honeypotStyle, useFormToken } from "../lib/formToken.js";
import { addDays, clean, FIELDS, newIdempotencyKey, prettyDate, SERVICES, TIMES, todayIn, validateField, validateForm } from "../lib/appointmentForm.js";

const BOOK_CSS = `
  .book-grid { align-items: start; }

  .book-left { position: sticky; top: calc(var(--dh-header-h) + 32px); }
  .book-left__text { margin-top: 24px; }
  .book-left__text > p:first-child { font-size: 1.2rem; line-height: 1.6; color: var(--dh-ink); }

  .book-form-card {
    display: grid;
    gap: 18px;
    padding: clamp(24px, 4vw, 48px);
    border: 1px solid var(--dh-line);
    border-radius: var(--dh-radius-lg);
    background: #fff;
  }

  .book-form-card__title {
    margin-bottom: 8px;
    padding-bottom: 20px;
    border-bottom: 1px solid var(--dh-line);
    font-size: 1.35rem;
  }

  .book-note { margin: -6px 0 0; font-size: 13.5px; color: var(--dh-muted); }
  .book-req { color: var(--dh-crisis); }
  .book-opt { margin-left: 6px; font-size: 12.5px; font-weight: 500; color: var(--dh-muted); }
  .book-form .dh-field { gap: 6px; }
  .book-form .dh-input[aria-invalid="true"] { border-color: var(--dh-crisis); box-shadow: 0 0 0 3px rgba(180, 35, 24, 0.08); }
  .book-err { display: flex; align-items: flex-start; gap: 6px; margin: 0; font-size: 13px; font-weight: 500; line-height: 1.45; color: var(--dh-crisis); }
  .book-err svg { flex-shrink: 0; margin-top: 2px; }
  .book-hint { margin: 0; font-size: 12.5px; color: var(--dh-muted); }
  .book-count { margin: 0; text-align: right; font-size: 12px; color: var(--dh-muted); }

  .book-done { display: grid; gap: 16px; }
  .book-done__icon { display: grid; place-items: center; width: 56px; height: 56px; border-radius: 50%; background: var(--dh-success-50); color: var(--dh-success); }
  .book-done h3 { margin: 0; }
  .book-done p { margin: 0; font-size: 15.5px; line-height: 1.65; color: var(--dh-ink-2); }
  .book-done dl { display: grid; gap: 10px; margin: 0; padding: 16px 18px; border-radius: var(--dh-radius); background: var(--dh-paper); }
  .book-done dl div { display: grid; grid-template-columns: minmax(0, 150px) minmax(0, 1fr); gap: 12px; font-size: 14.5px; }
  .book-done dt { color: var(--dh-muted); }
  .book-done dd { margin: 0; font-weight: 600; color: var(--dh-ink); overflow-wrap: anywhere; }
  @media (max-width: 480px) { .book-done dl div { grid-template-columns: minmax(0, 1fr); gap: 2px; } }

  @media (max-width: 959px) {
    .book-left { position: static; }
  }
`;

const EMPTY = { name: "", email: "", phone: "", service: "", date: "", time: "", message: "" };
const LABELS = { name: "Full name", email: "Email address", phone: "Phone number", service: "Service", date: "Preferred date", time: "Preferred time", message: "Additional notes" };

export default function BookAppointment() {
  const API = import.meta.env.VITE_API_URL || "https://dovehealthservices.onrender.com";

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(null);
  const captchaRef = useRef(null);
  const [captchaOk, setCaptchaOk] = useState(false);
  const [captchaError, setCaptchaError] = useState("");
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const [honeypot, setHoneypot] = useState("");
  // Server-checked security question + token (see lib/formToken.js).
  const formToken = useFormToken(API, "book");
  // One key per request: a retry after a lost response can't create a second enquiry.
  const keyRef = useRef(newIdempotencyKey());
  const busy = useRef(false);

  const today = useMemo(() => todayIn(), []);

  function handleChange(e) {
    const { name, value } = e.target;
    const next = { ...form, [name]: value };
    setForm(next);
    // After a field has been visited (or a submit attempt), re-check it as the user types.
    if (touched[name] || submitted) setErrors((er) => ({ ...er, [name]: validateField(name, next) }));
  }

  function handleBlur(e) {
    const { name } = e.target;
    setTouched((t) => ({ ...t, [name]: true }));
    // Don't flag an empty field just for tabbing through it; the submit check covers that.
    if (form[name] || submitted) setErrors((er) => ({ ...er, [name]: validateField(name, form) }));
  }

  function focusFirst(errs) {
    const first = FIELDS.find((f) => errs[f]);
    if (first) document.getElementById(`book-${first}`)?.focus();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy.current) return; // repeated clicks
    setSubmitted(true);
    setError("");
    const errs = validateForm(form);
    setErrors(errs);
    if (Object.keys(errs).length) return focusFirst(errs);
    if (!captchaOk) {
      setCaptchaError("Please answer the security question.");
      return;
    }
    setCaptchaError("");

    busy.current = true;
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/appointment`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          ...clean(form),
          idempotencyKey: keyRef.current,
          formToken: formToken.token || undefined,
          captchaAnswer,
          [HONEYPOT_FIELD]: honeypot,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.status === 400 && data?.errors) {
        const serverErrs = Object.fromEntries(Object.entries(data.errors).filter(([k]) => FIELDS.includes(k)));
        setErrors(serverErrs);
        setError(Object.keys(serverErrs).length ? "" : data.message || "Please check the form and try again.");
        focusFirst(serverErrs);
        return;
      }
      if (!res.ok || !data?.ok) {
        throw new Error(data?.message || "We couldn't send your request. Please check your connection and try again.");
      }
      // Saved on the server: only now show success.
      setDone({ ...clean(form), reference: data.reference, emailStatus: data.confirmationEmail });
      setForm(EMPTY);
      setErrors({});
      setTouched({});
      setSubmitted(false);
      keyRef.current = newIdempotencyKey();
      captchaRef.current?.regenerate(); // also fetches a new token (each one is single-use)
      setCaptchaOk(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err.message && err.message !== "Failed to fetch" ? err.message : "We couldn't reach our server. Please check your connection and try again — your details are still here.");
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  const fieldProps = (name) => ({
    id: `book-${name}`,
    name,
    value: form[name],
    onChange: handleChange,
    onBlur: handleBlur,
    "aria-invalid": errors[name] ? "true" : undefined,
    "aria-describedby": errors[name] ? `book-${name}-err` : undefined,
    className: "dh-input",
  });

  const label = (name, required = true) => (
    <label className="dh-label" htmlFor={`book-${name}`}>
      {LABELS[name]}
      {required ? <span className="book-req" aria-hidden="true"> *</span> : <span className="book-opt">(optional)</span>}
    </label>
  );

  const err = (name) =>
    errors[name] ? (
      <p id={`book-${name}-err`} className="book-err" role="alert">
        <AlertCircle size={14} aria-hidden="true" />
        {errors[name]}
      </p>
    ) : null;

  return (
    <div className="book-page">
      <style>{BOOK_CSS}</style>

      {/* HEADER */}
      <PageHero breadcrumb="Dove Health > Book Appointment" title="Book an Appointment" />

      {/* MAIN */}
      <section className="dh-section dh-section--paper">
        <div className="dh-container dh-grid book-grid">
          {/* LEFT */}
          <div className="dh-col-5 book-left" data-reveal>
            <h2 className="dh-h2">Schedule Your Mental Health Consultation</h2>
            <div className="dh-prose book-left__text">
              <p>Take the first step toward recovery and emotional well-being.</p>
              <p>Complete the form and our team will contact you shortly.</p>
            </div>
          </div>

          {/* FORM */}
          <div className="dh-col-7 book-form-card" data-reveal style={{ "--dh-reveal-delay": "120ms" }}>
            {done ? (
              <div className="book-done" role="status" aria-live="polite">
                <span className="book-done__icon" aria-hidden="true">
                  <CheckCircle2 size={28} />
                </span>
                <h3 className="dh-h3">Thank you — your request has been received</h3>
                <p>
                  Our team will review your request and contact you about the next steps. This is a request, not yet a confirmed appointment.
                </p>
                <dl>
                  <div><dt>Reference</dt><dd>{done.reference}</dd></div>
                  <div><dt>Service</dt><dd>{done.service}</dd></div>
                  <div><dt>Preferred date</dt><dd>{prettyDate(done.date)}</dd></div>
                  <div><dt>Preferred time</dt><dd>{TIMES.find((t) => t.value === done.time)?.label || "No preference"}</dd></div>
                </dl>
                <p>
                  {done.emailStatus === "sent"
                    ? <>We've sent a confirmation to <strong>{done.email}</strong>.</>
                    : done.emailStatus === "failed" || done.emailStatus === "pending"
                      ? <>We couldn't send a confirmation email just now, but your request is saved and our team will be in touch.</>
                      : <>Your request is saved and our team will be in touch.</>}{" "}
                  Questions? Call <a href="tel:+14109882335">+1 (410) 988-2335</a>.
                </p>
                <div>
                  <button type="button" className="dh-btn dh-btn--secondary" onClick={() => setDone(null)}>
                    Make another request
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h3 className="dh-h3 book-form-card__title">Appointment Request Form</h3>
                <p className="book-note">Fields marked <span className="book-req">*</span> are required.</p>

                {error && (
                  <div className="dh-alert dh-alert--error" role="alert">
                    <AlertCircle size={18} aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="dh-form book-form" noValidate>
                  <div className="dh-field">
                    {label("name")}
                    <input {...fieldProps("name")} type="text" autoComplete="name" maxLength={100} placeholder="Full Name" required />
                    {err("name")}
                  </div>

                  <div className="dh-form-row">
                    <div className="dh-field">
                      {label("email")}
                      <input {...fieldProps("email")} type="email" autoComplete="email" inputMode="email" maxLength={254} placeholder="name@example.com" required />
                      {err("email")}
                    </div>
                    <div className="dh-field">
                      {label("phone")}
                      <input {...fieldProps("phone")} type="tel" autoComplete="tel" inputMode="tel" maxLength={25} placeholder="410-555-0123" required />
                      {err("phone")}
                    </div>
                  </div>

                  <div className="dh-field">
                    {label("service")}
                    <select {...fieldProps("service")} required>
                      <option value="">Select a service</option>
                      {SERVICES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    {err("service")}
                  </div>

                  <div className="dh-form-row">
                    <div className="dh-field">
                      {label("date")}
                      <input {...fieldProps("date")} type="date" min={today} max={addDays(today, 365)} required />
                      {err("date")}
                    </div>
                    <div className="dh-field">
                      {label("time", false)}
                      <select {...fieldProps("time")}>
                        {TIMES.map((t) => (
                          <option key={t.value} value={t.value}>{t.label}</option>
                        ))}
                      </select>
                      {err("time")}
                    </div>
                  </div>

                  <div className="dh-field">
                    {label("message", false)}
                    <textarea {...fieldProps("message")} maxLength={2000} placeholder="Anything we should know (optional)"></textarea>
                    <p className="book-count" aria-hidden="true">{form.message.length} / 2000</p>
                    {err("message")}
                  </div>

                  {/* Honeypot: hidden from people; filled in only by bots. */}
                  <div style={honeypotStyle} aria-hidden="true">
                    <label htmlFor="book-website">Website</label>
                    <input id="book-website" name={HONEYPOT_FIELD} type="text" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
                  </div>

                  <MathCaptcha
                    ref={captchaRef}
                    serverChallenge={formToken.challenge}
                    onRefresh={formToken.refresh}
                    onAnswerChange={setCaptchaAnswer}
                    onValidChange={(ok) => { setCaptchaOk(ok); if (ok) setCaptchaError(""); }}
                  />
                  {captchaError && (
                    <p className="book-err" role="alert">
                      <AlertCircle size={14} aria-hidden="true" />
                      {captchaError}
                    </p>
                  )}

                  <button type="submit" disabled={loading} aria-busy={loading} className="dh-btn dh-btn--primary dh-btn--block">
                    {loading ? "Submitting…" : error ? "Try again" : "Submit Appointment Request"}
                  </button>
                  <p className="book-hint">
                    <Phone size={12} aria-hidden="true" style={{ verticalAlign: "-1px" }} /> Prefer to talk? Call <a href="tel:+14109882335">+1 (410) 988-2335</a>. In an emergency, call 911.
                  </p>
                </form>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
