import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import PageHero from "../../components/ui/PageHero";
import CtaBand from "../../components/ui/CtaBand";
import ArrowIcon from "../../components/ui/ArrowIcon";

const SERVICE_PAGE_CSS = `
  .svc-layout { align-items: start; }

  .svc-intro { position: sticky; top: calc(var(--dh-header-h) + 32px); }
  .svc-intro .dh-lead { margin-top: 20px; }

  .svc-list { margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--dh-ink); }

  .svc-item { position: relative; border-bottom: 1px solid var(--dh-line-strong); }

  /* The open row is marked by a brand rule along its top edge. */
  .svc-item::before {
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

  .svc-item.is-open::before { transform: scaleX(1); }

  .svc-item__row {
    display: grid;
    grid-template-columns: 56px minmax(0, 1fr);
    gap: 4px 12px;
    padding: 30px 0;
  }

  .svc-item__row .dh-index {
    padding-top: 2px;
    font-family: var(--dh-font-serif);
    font-size: 19px;
    font-style: italic;
    font-weight: 400;
    letter-spacing: 0;
  }

  .svc-item__title {
    margin: 0;
    font-family: var(--dh-font-serif);
    font-size: clamp(1.4rem, 1.2rem + 0.6vw, 1.75rem);
    font-weight: 400;
    letter-spacing: -0.012em;
    transition: color 0.3s;
  }

  .svc-item:hover .svc-item__title,
  .svc-item.is-open .svc-item__title { color: var(--dh-brand); }

  .svc-item__summary {
    grid-column: 2;
    margin: 8px 0 0;
    max-width: 58ch;
    font-size: 16px;
    line-height: 1.65;
    color: var(--dh-ink-2);
  }

  .svc-toggle {
    grid-column: 2;
    justify-self: start;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-top: 14px;
    padding: 4px 0;
    border: 0;
    background: transparent;
    font-family: var(--dh-font-sans);
    font-size: 14.5px;
    font-weight: 600;
    color: var(--dh-brand);
    cursor: pointer;
  }

  .svc-toggle__icon {
    display: inline-grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border: 1px solid rgba(11, 64, 119, 0.3);
    border-radius: 50%;
    transition: background-color 0.3s, border-color 0.3s, color 0.3s;
  }

  .svc-toggle:hover .svc-toggle__icon,
  .svc-toggle.open .svc-toggle__icon { background: var(--dh-brand); border-color: var(--dh-brand); color: #fff; }
  .svc-toggle svg { transition: transform 0.45s var(--dh-ease-out); }
  .svc-toggle.open svg { transform: rotate(180deg); }

  .svc-details {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows 0.5s var(--dh-ease-out);
  }

  .svc-details.open { grid-template-rows: 1fr; }
  .svc-details__inner { overflow: hidden; }

  .svc-details__list { opacity: 0; transform: translateY(-6px); transition: opacity 0.3s, transform 0.5s var(--dh-ease-out); }
  .svc-details.open .svc-details__list { opacity: 1; transform: none; transition-delay: 0.1s; }

  .svc-details__list {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 20px 32px;
    margin: 0 0 32px 68px;
    padding: 26px 28px;
    border-left: 2px solid var(--dh-accent-soft);
    border-radius: 0 var(--dh-radius) var(--dh-radius) 0;
    background: var(--dh-paper);
  }

  @media (min-width: 760px) {
    .svc-details__list { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  }

  @media (max-width: 520px) {
    .svc-details__list { margin-left: 0; }
  }

  .svc-detail__label {
    margin: 0 0 6px;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--dh-dove);
  }

  .svc-detail__text { margin: 0; font-size: 15px; line-height: 1.65; color: var(--dh-ink-2); }
`;

/**
 * Shared layout for the four service pages (OMHC, PRP, Family and Personal
 * counseling). Each page passes its own wording, service list and photo.
 */
export default function ServicePage({
  breadcrumb,
  title,
  introTitle,
  introText,
  services,
  ctaTitle,
  ctaText,
  image,
}) {
  return (
    <div className="service-page">
      <style>{SERVICE_PAGE_CSS}</style>

      {/* HEADER */}
      <PageHero
        breadcrumb={breadcrumb}
        title={title}
        image={image ? { src: image.src, alt: title, ratio: "4 / 3", focus: image.focus } : undefined}
      />

      {/* INTRO + SERVICES */}
      <section className="dh-section">
        <div className="dh-container dh-grid svc-layout">
          <div className="dh-col-4 svc-intro" data-reveal>
            <h2 className="dh-h2">{introTitle}</h2>
            <p className="dh-lead">{introText}</p>
          </div>

          <ol className="dh-col-8 svc-list">
            {services.map((service, index) => (
              <ServiceItem key={index} index={index} {...service} />
            ))}
          </ol>
        </div>
      </section>

      {/* CTA */}
      <CtaBand title={ctaTitle} text={ctaText}>
        <Link to="/book-appointment" className="dh-btn dh-btn--light">
          Book Appointment
          <ArrowIcon />
        </Link>
      </CtaBand>
    </div>
  );
}

/* SERVICE ROW WITH LEARN MORE TOGGLE */
function ServiceItem({ index, title, summary, what, who, expect }) {
  const [open, setOpen] = useState(false);
  const id = `svc-details-${index}`;

  return (
    <li className={`svc-item${open ? " is-open" : ""}`} data-reveal style={{ "--dh-reveal-delay": `${(index % 3) * 60}ms` }}>
      <div className="svc-item__row">
        <span className="dh-index" aria-hidden="true">
          {String(index + 1).padStart(2, "0")}
        </span>
        <h3 className="dh-h3 svc-item__title">{title}</h3>
        <p className="svc-item__summary">{summary}</p>
        <button
          type="button"
          className={`svc-toggle${open ? " open" : ""}`}
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls={id}
        >
          {open ? "Show less" : "Learn More"}
          <span className="svc-toggle__icon" aria-hidden="true">
            <ChevronDown size={15} />
          </span>
        </button>
      </div>

      <div id={id} className={`svc-details${open ? " open" : ""}`} aria-hidden={!open}>
        <div className="svc-details__inner">
          <div className="svc-details__list">
            <div>
              <p className="svc-detail__label">What it is</p>
              <p className="svc-detail__text">{what}</p>
            </div>
            <div>
              <p className="svc-detail__label">Who it's for</p>
              <p className="svc-detail__text">{who}</p>
            </div>
            <div>
              <p className="svc-detail__label">What to expect</p>
              <p className="svc-detail__text">{expect}</p>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}
