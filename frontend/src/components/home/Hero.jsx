import { useState, useEffect } from "react";
import { Phone, ShieldCheck } from "lucide-react";
import ArrowIcon from "../ui/ArrowIcon";
import heroImg from "../../assets/hero/hero-session-wide.webp";
import heroImgSm from "../../assets/hero/hero-session-wide-760.webp";

const SLIDE_MS = 5000;

const HERO_CSS = `
  /* Split hero: copy on warm paper, the photograph running to the window edge. */
  .home-hero {
    position: relative;
    background: var(--dh-paper);
    border-bottom: 1px solid var(--dh-line);
  }

  .home-hero__grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }

  .home-hero__copy {
    position: relative;
    z-index: 1;
    padding: clamp(48px, 9vw, 96px) var(--dh-gutter) clamp(56px, 8vw, 88px);
  }

  .home-hero__media {
    position: relative;
    margin: 0;
    overflow: hidden;
    aspect-ratio: 4 / 3;
    background: var(--dh-paper-2);
    animation: dh-unveil 1.3s var(--dh-ease-out) 0.15s both;
  }

  .home-hero__depth { position: absolute; inset: 0; }

  .home-hero__media img {
    position: absolute;
    inset: 0;
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 45% 30%;
    animation: dh-settle 2.2s var(--dh-ease-out) 0.15s both;
  }

  /* A light navy wash at the foot of the photo seats the credentials note. */
  .home-hero__media::after {
    content: "";
    position: absolute;
    inset: 55% 0 0 0;
    background: linear-gradient(to top, rgba(12, 36, 64, 0.45), transparent);
    pointer-events: none;
  }

  .home-hero__note {
    position: absolute;
    z-index: 1;
    left: clamp(16px, 3vw, 36px);
    bottom: clamp(16px, 3vw, 36px);
    display: flex;
    align-items: center;
    gap: 14px;
    max-width: min(360px, calc(100% - 32px));
    padding: 14px 18px 14px 14px;
    border-radius: var(--dh-radius-lg);
    background: rgba(255, 255, 255, 0.96);
    box-shadow: 0 18px 40px -22px rgba(12, 36, 64, 0.6);
    animation: dh-rise 0.9s var(--dh-ease-out) 0.9s both;
  }

  .home-hero__note-icon {
    display: grid;
    place-items: center;
    flex: none;
    width: 40px;
    height: 40px;
    border-radius: var(--dh-radius);
    background: var(--dh-sky-50);
    color: var(--dh-brand);
  }

  .home-hero__note strong { display: block; font-size: 14px; font-weight: 600; line-height: 1.35; color: var(--dh-ink); }
  .home-hero__note span { display: block; font-size: 12.5px; line-height: 1.4; color: var(--dh-muted); }

  @media (min-width: 1024px) {
    .home-hero__grid {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      min-height: min(calc(100vh - var(--dh-header-h)), 820px);
    }

    /* align the copy with the site container's left edge */
    .home-hero__copy {
      align-self: center;
      padding-left: max(var(--dh-gutter), calc((100vw - var(--dh-container)) / 2));
      padding-right: clamp(32px, 4vw, 72px);
    }

    .home-hero__media { aspect-ratio: auto; }
  }

  .home-hero__stack { display: grid; }
  .home-hero__stack > * { grid-area: 1 / 1; visibility: hidden; }
  .home-hero__stack > .is-active { visibility: visible; }

  .home-hero__animate { animation: dh-rise 0.8s var(--dh-ease-out) both; }
  .home-hero__animate.d1 { animation-delay: 0.06s; }
  .home-hero__animate.d2 { animation-delay: 0.14s; }

  /* Sized to the copy column so every slide's headline sets on two lines
     (no reserved empty line when the slides rotate). */
  .home-hero__copy { container-type: inline-size; }
  .home-hero__title { white-space: pre-line; font-size: clamp(2.4rem, 11.6cqi, 5.2rem); }
  .home-hero__title em { display: inline-block; padding-right: 0.06em; }

  .home-hero__desc { margin-top: 28px; max-width: 46ch; }
  .home-hero__desc > p { margin: 0; }

  .home-hero__ctas { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 40px; }
  .home-hero__ctas .dh-btn { min-height: 54px; padding: 0 26px; }

  /* Slide indicators: each bar fills over the slide's display time. */
  .home-hero__dots {
    display: flex;
    gap: 10px;
    margin-top: clamp(40px, 6vw, 64px);
  }

  .home-hero__dot {
    position: relative;
    width: 56px;
    height: 24px;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: pointer;
  }

  .home-hero__dot::before,
  .home-hero__dot > span {
    content: "";
    position: absolute;
    left: 0;
    top: 50%;
    height: 2px;
    transform: translateY(-50%);
  }

  .home-hero__dot::before { right: 0; background: var(--dh-line-strong); }
  .home-hero__dot > span { width: 0; background: var(--dh-brand); }
  .home-hero__dot.is-active > span { width: 100%; animation: home-hero-fill ${SLIDE_MS}ms linear both; }
  .home-hero.is-paused .home-hero__dot.is-active > span { animation-play-state: paused; }

  @keyframes home-hero-fill {
    from { width: 0; }
    to { width: 100%; }
  }

  @media (max-width: 520px) {
    .home-hero__ctas .dh-btn { flex: 1 1 100%; }
  }

  @media (prefers-reduced-motion: reduce) {
    .home-hero__media,
    .home-hero__media img,
    .home-hero__note,
    .home-hero__animate,
    .home-hero__dot.is-active > span { animation: none !important; }
  }
`;

export default function Hero() {
  const slides = [
  {
    label: "Mental Health & Recovery Services",
    title: "Mental wellness,\nlife success",
    desc: "Dove Health provides compassionate, evidence-based mental health and substance use treatment, with personalized care designed to support recovery, wellness, and long-term success.",
  },
  {
    label: "Outpatient Mental Health Services",
    title: "Empowering minds,\ntransforming lives",
    desc: "Access professional outpatient mental health services, including OMHC, PRP programs, counseling, and personalized behavioral health support tailored to your individual needs.",
  },
];
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    // Respect reduced-motion preferences: no automatic rotation.
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (paused || reduceMotion) return undefined;

    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, SLIDE_MS);

    return () => clearInterval(interval);
  }, [paused, slides.length, index]);

  return (
    <section
      className={`home-hero${paused ? " is-paused" : ""}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <style>{HERO_CSS}</style>

      <div className="home-hero__grid">
        <div className="home-hero__copy">
          {/* All slides share one grid cell, so the block keeps the height of the
              tallest slide and nothing below it shifts when the text rotates. */}
          <div className="home-hero__stack">
            {slides.map((slide, i) => (
              <p
                key={`label-${i}-${index}`}
                className={`dh-kicker${i === index ? " is-active home-hero__animate" : ""}`}
                aria-hidden={i !== index}
              >
                {slide.label}
              </p>
            ))}
          </div>

          <h1 className="dh-display home-hero__title home-hero__stack">
            {slides.map((slide, i) => {
              const [first, second] = slide.title.split("\n");
              return (
                <span
                  key={`title-${i}-${index}`}
                  className={i === index ? "is-active home-hero__animate d1" : undefined}
                  aria-hidden={i !== index}
                >
                  {first}
                  {"\n"}
                  <em>{second}</em>
                </span>
              );
            })}
          </h1>

          <div className="home-hero__desc home-hero__stack">
            {slides.map((slide, i) => (
              <p
                key={`desc-${i}-${index}`}
                className={`dh-lead${i === index ? " is-active home-hero__animate d2" : ""}`}
                aria-hidden={i !== index}
              >
                {slide.desc}
              </p>
            ))}
          </div>

          <div className="home-hero__ctas">
            <a href="/book-appointment" className="dh-btn dh-btn--primary">
              Book appointment
              <ArrowIcon />
            </a>
            <a href="tel:+14109882335" className="dh-btn dh-btn--secondary">
              <Phone size={17} aria-hidden="true" />
              Call us now
            </a>
          </div>

          <div className="home-hero__dots">
            {slides.map((_, i) => (
              <button
                key={`${i}-${index}`}
                onClick={() => setIndex(i)}
                className={`home-hero__dot${i === index ? " is-active" : ""}`}
                aria-label={`Show slide ${i + 1}`}
                aria-current={i === index ? "true" : undefined}
              >
                <span aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>

        <figure className="home-hero__media">
          <div className="home-hero__depth dh-parallax" aria-hidden="true">
            <img
              src={heroImg}
              srcSet={`${heroImgSm} 760w, ${heroImg} 1400w`}
              sizes="(min-width: 1024px) 50vw, 100vw"
              alt=""
              width={1400}
              height={1375}
              fetchPriority="high"
              decoding="async"
            />
          </div>
          <figcaption className="home-hero__note">
            <span className="home-hero__note-icon" aria-hidden="true">
              <ShieldCheck size={20} />
            </span>
            <span>
              <strong>Joint Commission accredited</strong>
              <span>Licensed Maryland behavioral health provider</span>
            </span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
