import { useState } from "react";
import { Link } from "react-router-dom";

import omhcImg from "../../assets/services/omhc.jpg";
import prpImg from "../../assets/services/prp.jpg";
import familyImg from "../../assets/services/family.jpg";
import personalImg from "../../assets/about/therapy4.jpg";
import ArrowIcon from "../ui/ArrowIcon";
import { SERVICE_SUMMARIES } from "../../data/siteInfo";

// Title, description and link come from data/siteInfo.js (shared with the chatbot).
const summary = (key) => {
  const { title, desc, link } = SERVICE_SUMMARIES.find((s) => s.key === key);
  return { title, desc, link };
};

const SERVICES_CSS = `
  .home-services { background: var(--dh-mist); }

  .home-services__head { align-items: end; margin-bottom: clamp(40px, 5vw, 72px); }

  .home-services__layout { align-items: start; }

  /* Sticky photo that follows the service in focus (desktop). */
  .home-services__stage { display: none; }

  @media (min-width: 960px) {
    .home-services__stage {
      display: block;
      position: sticky;
      top: calc(var(--dh-header-h) + 24px);
    }
  }

  .home-services__frame {
    position: relative;
    aspect-ratio: 4 / 5;
    overflow: hidden;
    border-radius: var(--dh-radius-sm);
    background: var(--dh-paper-2);
  }

  .home-services__frame img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    opacity: 0;
    transform: scale(1.06);
    transition: opacity 0.7s var(--dh-ease-out), transform 1.4s var(--dh-ease-out);
  }

  .home-services__frame img.is-active { opacity: 1; transform: scale(1); }

  .home-services__caption {
    display: flex;
    align-items: baseline;
    gap: 12px;
    margin-top: 16px;
    font-size: 14px;
    font-weight: 500;
    color: var(--dh-muted);
  }

  .home-services__caption b { font-family: var(--dh-font-serif); font-size: 18px; font-weight: 400; color: var(--dh-accent-ink); }

  .home-services__list { margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--dh-ink); }

  .home-service {
    position: relative;
    display: grid;
    grid-template-columns: 56px minmax(0, 1fr);
    gap: 6px 20px;
    padding: clamp(24px, 3vw, 34px) 0;
    border-bottom: 1px solid var(--dh-line-strong);
    color: inherit;
    text-decoration: none;
  }

  /* A brand rule draws along the row's top edge while it is in focus. */
  .home-service::before {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    top: -1px;
    height: 2px;
    background: var(--dh-brand);
    transform: scaleX(0);
    transform-origin: left;
    transition: transform 0.6s var(--dh-ease-out);
  }

  .home-service.is-active::before { transform: scaleX(1); }

  .home-service__num {
    font-family: var(--dh-font-serif);
    font-size: 20px;
    line-height: 1.6;
    color: var(--dh-muted);
    transition: color 0.3s;
  }

  .home-service.is-active .home-service__num { color: var(--dh-accent-ink); }

  .home-service__title {
    margin: 0;
    font-family: var(--dh-font-serif);
    font-size: clamp(1.45rem, 1.2rem + 0.8vw, 1.95rem);
    font-weight: 400;
    letter-spacing: -0.015em;
    line-height: 1.2;
    color: var(--dh-ink);
    transition: color 0.3s;
  }

  .home-service.is-active .home-service__title { color: var(--dh-brand); }

  .home-service__desc {
    grid-column: 2;
    max-width: 52ch;
    margin: 6px 0 0;
    font-size: 15.5px;
    line-height: 1.65;
    color: var(--dh-ink-2);
  }

  .home-service__more {
    grid-column: 2;
    justify-self: start;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-top: 14px;
    font-size: 14.5px;
    font-weight: 600;
    color: var(--dh-brand);
  }

  .home-service .dh-arrow { transition: transform 0.4s var(--dh-ease-out); }
  .home-service.is-active .dh-arrow { transform: translateX(5px); }

  .home-service__thumb { display: none; }

  @media (max-width: 959px) {
    .home-service { grid-template-columns: 40px minmax(0, 1fr); }
    .home-service__thumb {
      display: block;
      grid-column: 1 / -1;
      margin-bottom: 18px;
      aspect-ratio: 16 / 9;
      overflow: hidden;
      border-radius: var(--dh-radius-sm);
      background: var(--dh-paper-2);
    }
    .home-service__thumb img { display: block; width: 100%; height: 100%; object-fit: cover; }
  }

  @media (max-width: 520px) {
    .home-service__desc,
    .home-service__more { grid-column: 1 / -1; }
  }
`;

export default function Services() {
  const services = [
    { ...summary("omhc"), img: omhcImg },
    { ...summary("prp"), img: prpImg },
    { ...summary("family"), img: familyImg },
    { ...summary("personal"), img: personalImg },
  ];
  const [active, setActive] = useState(0);

  return (
    <section className="dh-section home-services">
      <style>{SERVICES_CSS}</style>

      <div className="dh-container">
        <div className="dh-grid home-services__head" data-reveal>
          <div className="dh-col-7">
            <span className="dh-kicker">Our Services</span>
            <h2 className="dh-h2">
              Specialist Mental Health Consultation Services
            </h2>
          </div>
          <p className="dh-lead dh-col-5">
            Comprehensive behavioral healthcare designed to promote recovery,
            emotional resilience, and long-term personal growth.
          </p>
        </div>

        <div className="dh-grid home-services__layout">
          <div className="dh-col-5 home-services__stage" aria-hidden="true">
            <div className="home-services__frame" data-reveal="image">
              {services.map((service, i) => (
                <img
                  key={service.title}
                  src={service.img}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className={i === active ? "is-active" : undefined}
                />
              ))}
            </div>
            <p className="home-services__caption">
              <b>{String(active + 1).padStart(2, "0")}</b>
              {services[active].title}
            </p>
          </div>

          <ul className="dh-col-6 dh-col-start-7 home-services__list">
            {services.map((service, i) => (
              <li key={service.title} data-reveal style={{ "--dh-reveal-delay": `${i * 70}ms` }}>
                <Link
                  to={service.link}
                  className={`home-service${i === active ? " is-active" : ""}`}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                >
                  <span className="home-service__thumb">
                    <img src={service.img} alt={service.title} loading="lazy" decoding="async" />
                  </span>
                  <span className="home-service__num" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="home-service__title">{service.title}</h3>
                  <p className="home-service__desc">{service.desc}</p>
                  <span className="home-service__more">
                    Read More
                    <ArrowIcon />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
