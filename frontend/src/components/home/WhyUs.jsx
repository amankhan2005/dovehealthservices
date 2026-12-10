import whyImg from "../../assets/whyus.jpg";

const WHYUS_CSS = `
  .home-why { background: var(--dh-night); color: rgba(255, 255, 255, 0.74); }

  /* Full-width photograph; the copy sits on a navy wash on the right so the
     people in the photo (left of centre) stay clear. */
  .home-why__band {
    position: relative;
    overflow: hidden;
    isolation: isolate;
  }

  .home-why__photo { position: relative; aspect-ratio: 16 / 10; overflow: hidden; }

  .home-why__photo img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 24% 34%;
  }

  .home-why__caption {
    position: absolute;
    left: var(--dh-gutter);
    bottom: 20px;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0;
    font-size: 13px;
    font-weight: 500;
    color: rgba(255, 255, 255, 0.86);
    text-shadow: 0 1px 8px rgba(0, 0, 0, 0.35);
  }

  .home-why__caption::before { content: ""; width: 18px; height: 1px; background: currentColor; }

  .home-why__copy { padding: clamp(40px, 7vw, 64px) var(--dh-gutter) 0; }

  @media (min-width: 960px) {
    .home-why__band { min-height: clamp(520px, 72vh, 700px); display: flex; align-items: center; }

    .home-why__photo { position: absolute; inset: 0; z-index: -2; aspect-ratio: auto; }

    .home-why__band::after {
      content: "";
      position: absolute;
      inset: 0;
      z-index: -1;
      background: linear-gradient(270deg, rgba(12, 36, 64, 0.95) 0%, rgba(12, 36, 64, 0.86) 38%, rgba(12, 36, 64, 0.2) 70%, rgba(12, 36, 64, 0.05) 100%);
    }

    .home-why__copy {
      width: 100%;
      max-width: calc(var(--dh-container) + var(--dh-gutter) * 2);
      margin-inline: auto;
      padding-block: clamp(72px, 9vw, 120px);
    }

    .home-why__copy-inner { max-width: 500px; margin-left: auto; }
  }

  .home-why__intro {
    margin: 24px 0 0;
    font-size: clamp(1.05rem, 1rem + 0.25vw, 1.18rem);
    line-height: 1.7;
    color: rgba(255, 255, 255, 0.82);
  }

  /* The four commitments, as a row with drawn rules and serif numerals. */
  .home-why__points { padding-block: clamp(48px, 6vw, 88px) clamp(72px, 9vw, 120px); }

  .home-why__list {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0 clamp(24px, 3vw, 40px);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  @media (min-width: 640px) { .home-why__list { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (min-width: 1100px) { .home-why__list { grid-template-columns: repeat(4, minmax(0, 1fr)); } }

  .home-why__item { position: relative; padding: 26px 0 28px; }

  .home-why__rule {
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    height: 1px;
    background: rgba(255, 255, 255, 0.28);
  }

  .home-why__num {
    display: block;
    margin-bottom: 18px;
    font-family: var(--dh-font-serif);
    font-size: 30px;
    font-style: italic;
    line-height: 1;
    color: var(--dh-accent-soft);
  }

  .home-why__item p {
    margin: 0;
    max-width: 30ch;
    font-size: 17px;
    font-weight: 500;
    line-height: 1.5;
    color: #fff;
  }
`;

export default function WhyUs() {
  const points = [
    "Personalized, client-centered recovery planning",
    "Licensed and highly experienced mental health specialists",
    "Evidence-based therapeutic approaches",
    "Safe, confidential and supportive care environment",
  ];

  return (
    <section className="home-why dh-on-dark">
      <style>{WHYUS_CSS}</style>

      <div className="home-why__band">
        <figure className="home-why__photo" style={{ margin: 0 }}>
          <div className="dh-parallax" style={{ position: "absolute", inset: 0 }}>
            <img
              src={whyImg}
              alt="Mental health therapy consultation"
              width={1500}
              height={1000}
              loading="lazy"
              decoding="async"
            />
          </div>
          <figcaption className="home-why__caption">Confidential & licensed care</figcaption>
        </figure>

        <div className="home-why__copy">
          <div className="home-why__copy-inner" data-reveal>
            <span className="dh-kicker">Why Choose Us</span>
            <h2 className="dh-h2">
              Excellence in Mental Wellness & Recovery Support
            </h2>
            <p className="home-why__intro">
              We combine clinical expertise with compassionate care to deliver
              comprehensive mental health services designed for long-term
              recovery, emotional resilience, and personal empowerment.
            </p>
          </div>
        </div>
      </div>

      <div className="dh-container home-why__points">
        <ol className="home-why__list">
          {points.map((item, index) => (
            <li key={index} className="home-why__item" data-reveal style={{ "--dh-reveal-delay": `${index * 90}ms` }}>
              <span className="home-why__rule" data-reveal="rule" style={{ "--dh-reveal-delay": `${index * 90}ms` }} aria-hidden="true" />
              <span className="home-why__num" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <p>{item}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
