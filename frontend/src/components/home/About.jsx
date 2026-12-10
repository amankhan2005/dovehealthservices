import { Check, ShieldCheck } from "lucide-react";
import ArrowIcon from "../ui/ArrowIcon";
import aboutImg from "../../assets/about.jpg";

const ABOUT_CSS = `
  .home-about__grid { align-items: center; }

  .home-about__body { margin-top: 26px; max-width: 56ch; }

  .home-about__credentials {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin: 34px 0 0;
    padding: 0;
    list-style: none;
  }

  .home-about__credentials li {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 9px 14px 9px 12px;
    border: 1px solid var(--dh-line-strong);
    border-radius: var(--dh-radius-pill);
    font-size: 14px;
    font-weight: 600;
    color: var(--dh-ink);
    transition: border-color 0.25s, background-color 0.25s;
  }

  .home-about__credentials li:hover { border-color: var(--dh-brand); background: var(--dh-sky-50); }
  .home-about__credentials svg { color: var(--dh-brand); flex-shrink: 0; }

  .home-about__foot {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 16px 32px;
    margin-top: 36px;
    padding-top: 28px;
    border-top: 1px solid var(--dh-line);
  }

  .home-about__trust {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 14px;
    color: var(--dh-muted);
  }

  .home-about__trust svg { color: var(--dh-dove); flex-shrink: 0; }

  /* Portrait set over an offset paper panel: one quiet layer of depth. */
  .home-about__visual { position: relative; padding-left: clamp(28px, 4vw, 56px); }

  .home-about__visual::before {
    content: "";
    position: absolute;
    left: 0;
    top: 22%;
    width: 62%;
    bottom: 44px;
    background: var(--dh-paper);
    border-radius: var(--dh-radius-sm);
  }

  .home-about__figure { position: relative; max-width: 440px; margin-left: auto; padding-bottom: 4px; }
  .home-about__figure .dh-frame { --dh-ratio: 4 / 5; --dh-focus: 50% 30%; }

  @media (max-width: 959px) {
    .home-about__figure { max-width: none; }
    .home-about__figure .dh-frame { --dh-ratio: 4 / 3.6; }
  }
`;

export default function About() {
  const credentials = [
    { label: "OMHC" },
    { label: "PRP" },
    { label: "DUI Education" },
  ];

  return (
    <section className="dh-section">
      <style>{ABOUT_CSS}</style>

      <div className="dh-container dh-grid home-about__grid">
        {/* CONTENT */}
        <div className="dh-col-6" data-reveal>
          <span className="dh-kicker">About Dove Health</span>
          <h2 className="dh-h2">
            Dedicated to mental wellness, <em>recovery</em> & lifelong support
          </h2>
          <p className="dh-lead home-about__body">
            Dove Health is a certified outpatient mental health clinic in
            Maryland providing comprehensive OMHC services,
            Psychiatric Rehabilitation Programs, DUI education, and
            behavioral health support. Our evidence-based approach focuses on
            personalized care, long-term recovery, and empowering individuals
            to live stable and meaningful lives.
          </p>

          <ul className="home-about__credentials">
            {credentials.map((c) => (
              <li key={c.label}>
                <Check size={16} strokeWidth={2.4} aria-hidden="true" />
                {c.label}
              </li>
            ))}
          </ul>

          <div className="home-about__foot">
            <a href="/about-us" className="dh-link">
              Learn More
              <ArrowIcon />
            </a>
            <span className="home-about__trust">
              <ShieldCheck size={18} aria-hidden="true" />
              Licensed Maryland behavioral health provider
            </span>
          </div>
        </div>

        {/* IMAGE */}
        <div className="dh-col-5 dh-col-start-8 home-about__visual">
          <figure className="dh-figure home-about__figure">
            <div className="dh-frame" data-reveal="image" style={{ "--dh-reveal-delay": "120ms" }}>
              <img
                src={aboutImg}
                alt="Professional mental health consultation at Dove Health"
                width={551}
                height={680}
                loading="lazy"
                decoding="async"
              />
            </div>
            <figcaption>Person-centered care</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
