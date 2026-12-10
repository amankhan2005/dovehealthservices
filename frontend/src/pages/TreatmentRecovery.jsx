import recoveryImg from "../assets/treatment/recovery.webp";
import { Link } from "react-router-dom";
import PageHero from "../components/ui/PageHero";
import CtaBand from "../components/ui/CtaBand";
import ArrowIcon from "../components/ui/ArrowIcon";

const TREATMENT_CSS = `
  .treatment-intro .dh-prose > p:first-child {
    font-family: var(--dh-font-serif);
    font-size: clamp(1.35rem, 1.1rem + 0.8vw, 1.8rem);
    line-height: 1.38;
    letter-spacing: -0.01em;
    color: var(--dh-ink);
  }

  .treatment-intro__title { position: sticky; top: calc(var(--dh-header-h) + 32px); align-self: start; }

  .treatment-plan__head { margin-bottom: clamp(48px, 6vw, 80px); max-width: 22ch; }

  /* A recovery path: three stages joined by a line that draws across. */
  .treatment-plan__path { position: relative; }

  .treatment-plan__cols {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 40px 48px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .treatment-plan__line {
    position: absolute;
    left: 23px;
    top: 24px;
    bottom: 24px;
    width: 1px;
    background: var(--dh-line-strong);
    transform-origin: top;
  }

  html.dh-reveal-ready .treatment-plan__line[data-reveal="rule"] { transform: scaleY(0); }
  html.dh-reveal-ready .treatment-plan__line[data-reveal="rule"].is-visible { transform: scaleY(1); }

  .treatment-plan__cols li { position: relative; display: grid; grid-template-columns: 48px minmax(0, 1fr); gap: 0 24px; }

  .treatment-plan__step {
    position: relative;
    z-index: 1;
    display: grid;
    place-items: center;
    width: 48px;
    height: 48px;
    border: 1px solid var(--dh-line-strong);
    border-radius: 50%;
    background: #fff;
    font-family: var(--dh-font-serif);
    font-size: 18px;
    font-style: italic;
    color: var(--dh-accent-ink);
  }

  .treatment-plan__cols p {
    margin: 10px 0 0;
    font-size: 17px;
    line-height: 1.7;
    color: var(--dh-ink-2);
  }

  @media (min-width: 860px) {
    .treatment-plan__cols { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .treatment-plan__line { left: 24px; right: 24px; top: 23px; bottom: auto; width: auto; height: 1px; transform-origin: left; }
    html.dh-reveal-ready .treatment-plan__line[data-reveal="rule"] { transform: scaleX(0); }
    html.dh-reveal-ready .treatment-plan__line[data-reveal="rule"].is-visible { transform: scaleX(1); }
    .treatment-plan__cols li { grid-template-columns: minmax(0, 1fr); }
    .treatment-plan__cols p { margin-top: 28px; max-width: 34ch; }
  }

  .treatment-recovery__head { position: sticky; top: calc(var(--dh-header-h) + 32px); align-self: start; }

  .treatment-recovery__list { margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--dh-ink); }

  .treatment-recovery__list li {
    padding: 26px 0;
    border-bottom: 1px solid var(--dh-line);
    font-family: var(--dh-font-serif);
    font-size: clamp(1.2rem, 1.05rem + 0.45vw, 1.45rem);
    line-height: 1.45;
    letter-spacing: -0.008em;
    color: var(--dh-ink);
  }

  .treatment-recovery__list li:last-child { font-style: italic; color: var(--dh-brand); }

  @media (prefers-reduced-motion: reduce) {
    html.dh-reveal-ready .treatment-plan__line[data-reveal="rule"] { transform: none !important; }
  }
`;

export default function TreatmentRecovery() {
  return (
    <div className="treatment-page">
      <style>{TREATMENT_CSS}</style>

      {/* HEADER */}
      <PageHero
        breadcrumb="Dove Health > Treatment & recovery"
        title="Treatment & recovery"
        image={{ src: recoveryImg, alt: "Mental health recovery support", ratio: "4 / 3", focus: "62% 40%" }}
      />

      {/* INTRO */}
      <section className="dh-section treatment-intro">
        <div className="dh-container dh-grid">
          <div className="dh-col-5 treatment-intro__title" data-reveal>
            <h2 className="dh-h2">Welcome to Dove Health</h2>
          </div>
          <div className="dh-prose dh-col-7" data-reveal style={{ "--dh-reveal-delay": "80ms" }}>
            <p>
              At Dove Health, we specialize in providing treatment
              and recovery support for individuals living with serious mental
              health conditions including schizophrenia, schizoaffective
              disorder, bipolar I disorder, and other behavioral health
              challenges.
            </p>
            <p>
              Our comprehensive outpatient programs are designed to help
              individuals manage symptoms, build independence, improve daily
              functioning, and achieve long-term emotional stability.
            </p>
            <p>
              We also provide support, education, and guidance for families and
              caregivers, recognizing their essential role in helping loved ones
              succeed in recovery.
            </p>
          </div>
        </div>
      </section>

      {/* PERSONALIZED PLAN */}
      <section className="dh-section dh-section--paper">
        <div className="dh-container">
          <h2 className="dh-h2 treatment-plan__head" data-reveal>Creating a personalized recovery plan</h2>
          <div className="treatment-plan__path">
          <span className="treatment-plan__line" data-reveal="rule" aria-hidden="true" />
          <ol className="treatment-plan__cols">
            <li data-reveal>
              <span className="treatment-plan__step" aria-hidden="true">01</span>
              <p>
                Every client receives an individualized treatment and recovery
                plan tailored to their specific needs, personal strengths, and
                life goals.
              </p>
            </li>
            <li data-reveal style={{ "--dh-reveal-delay": "80ms" }}>
              <span className="treatment-plan__step" aria-hidden="true">02</span>
              <p>
                Our licensed mental health professionals work collaboratively
                with clients to improve coping skills, emotional wellness, and
                daily functioning.
              </p>
            </li>
            <li data-reveal style={{ "--dh-reveal-delay": "160ms" }}>
              <span className="treatment-plan__step" aria-hidden="true">03</span>
              <p>
                Through our Psychiatric Rehabilitation Program (PRP) and
                Outpatient Mental Health Clinic (OMHC), we provide structured
                support to help individuals live independently and
                confidently.
              </p>
            </li>
          </ol>
          </div>
        </div>
      </section>

      {/* RECOVERY INFO */}
      <section className="dh-section">
        <div className="dh-container dh-grid">
          <div className="dh-col-5 treatment-recovery__head" data-reveal>
            <h2 className="dh-h2">Understanding mental health recovery</h2>
          </div>
          <ul className="dh-col-7 treatment-recovery__list" data-reveal style={{ "--dh-reveal-delay": "80ms" }}>
            <li>
              Mental health recovery is an ongoing journey of healing, personal
              growth, and improved quality of life.
            </li>
            <li>
              Recovery focuses on helping individuals develop independence,
              strengthen relationships, and achieve meaningful life goals.
            </li>
            <li>
              With the right treatment, professional support, and dedication,
              individuals can successfully manage their mental health condition.
            </li>
            <li>
              Dove Health is committed to helping every individual
              achieve a healthier, stable, and fulfilling future.
            </li>
          </ul>
        </div>
      </section>

      {/* CTA */}
      <CtaBand
        title="Start your recovery journey today"
        text="Contact Dove Health to learn how our programs can help you or your loved one achieve recovery and wellness."
      >
        <Link to="/contact-us" className="dh-btn dh-btn--light">
          Contact Dove Health
          <ArrowIcon />
        </Link>
      </CtaBand>
    </div>
  );
}
