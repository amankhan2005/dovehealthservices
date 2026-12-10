import { ShieldCheck } from "lucide-react";
import PageHero from "../components/ui/PageHero";
import programsImg from "../assets/about/therapy3.webp";
import programsImgSm from "../assets/about/therapy3-1200.webp";
import therapy2 from "../assets/about/therapy2.jpg";
import therapy3 from "../assets/about/accreditation-seal.webp";

const ABOUT_PAGE_CSS = `
  /* Who we are — statement layout */
  .about-who__title { position: sticky; top: calc(var(--dh-header-h) + 32px); align-self: start; }

  .about-who__statement { margin: 0 0 32px; }

  .about-who .dh-prose > p { font-size: 18px; }

  /* Mission — a large serif statement on the night band */
  .about-mission {
    position: relative;
    overflow: hidden;
    isolation: isolate;
    padding-block: clamp(80px, 10vw, 150px);
    background:
      radial-gradient(80% 120% at 0% 100%, rgba(67, 101, 133, 0.35), transparent 60%),
      var(--dh-night);
  }

  .about-mission__mark {
    position: absolute;
    z-index: -1;
    right: max(var(--dh-gutter), calc((100vw - var(--dh-container)) / 2));
    top: 50%;
    width: clamp(160px, 18vw, 260px);
    transform: translateY(-50%);
    opacity: 0.08;
    background-color: #fff;
  }

  .about-mission__label { color: #9fbad6; }

  .about-mission__quote {
    margin: 0;
    max-width: 24ch;
    font-family: var(--dh-font-serif);
    font-size: clamp(2rem, 1.3rem + 2.6vw, 3.6rem);
    font-weight: 400;
    line-height: 1.12;
    letter-spacing: -0.02em;
    color: #fff;
    text-wrap: balance;
  }

  .about-mission__quote em { font-style: italic; color: #c9d7e6; }

  /* Programs — image-led split */
  .about-programs { align-items: center; }
  .about-programs__figure .dh-frame { --dh-ratio: 5 / 4; --dh-focus: 40% 40%; }
  .about-programs .dh-prose { margin-top: 24px; }

  /* Accreditation — credential strip */
  .about-accred {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 32px 64px;
    align-items: center;
    padding: clamp(32px, 4vw, 48px);
    border: 1px solid var(--dh-line);
    border-radius: var(--dh-radius-lg);
    background: var(--dh-paper);
  }

  @media (min-width: 860px) {
    .about-accred { grid-template-columns: 220px minmax(0, 1fr); padding: clamp(40px, 5vw, 64px); }
  }

  .about-accred__seal { transition: transform 0.8s var(--dh-ease-out); }
  .about-accred:hover .about-accred__seal { transform: rotate(-6deg) scale(1.03); }

  .about-accred__seal { width: 160px; height: auto; display: block; }

  .about-accred__tag {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 18px;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.04em;
    color: var(--dh-brand);
  }

  .about-accred .dh-prose { margin-top: 18px; }
`;

export default function About() {
  return (
    <div className="about-page">
      <style>{ABOUT_PAGE_CSS}</style>

      {/* HEADER */}
      <PageHero
        breadcrumb="Dove Health > About us"
        title="About Dove Health"
        image={{ src: therapy2, alt: "Therapy session at Dove Health", ratio: "4 / 3", focus: "62% 35%" }}
      />

      {/* SECTION 1 — WHO WE ARE */}
      <section className="dh-section about-who">
        <div className="dh-container dh-grid">
          <div className="dh-col-4 about-who__title" data-reveal>
            <h2 className="dh-h2">Who we are</h2>
          </div>
          <div className="dh-col-8" data-reveal style={{ "--dh-reveal-delay": "80ms" }}>
            <p className="dh-statement about-who__statement">
              Dove Health (Dove Healthcare Services, LLC) is a certified
              outpatient mental health clinic provider approved by the Maryland Department of
              Behavioral Health Administration (BHA). We provide
              comprehensive psychiatric rehabilitation and outpatient mental
              health services to individuals across Maryland.
            </p>
            <div className="dh-prose">
              <p>
                Our mission is to empower individuals facing mental health
                challenges by delivering personalized, compassionate, and
                evidence-based care.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* MISSION */}
      <section className="about-mission dh-on-dark">
        <span className="dh-dove-mark about-mission__mark" aria-hidden="true" />
        <div className="dh-container" data-reveal>
          <h2 className="dh-kicker about-mission__label">Our mission</h2>
          <p className="about-mission__quote">
            To provide compassionate, high-quality behavioral healthcare
            that empowers individuals to live <em>independent and fulfilling
            lives.</em>
          </p>
        </div>
      </section>

      {/* SECTION 2 — PROGRAMS & SERVICES */}
      <section className="dh-section">
        <div className="dh-container dh-grid about-programs">
          <figure className="dh-figure dh-col-6 about-programs__figure">
            <div className="dh-frame" data-reveal="image">
              <img src={programsImgSm} srcSet={`${programsImgSm} 1200w, ${programsImg} 2048w`} sizes="(min-width: 960px) 50vw, 100vw" alt="Programs and services at Dove Health" width={1200} height={800} loading="lazy" decoding="async" />
            </div>
          </figure>
          <div className="dh-col-5 dh-col-start-8" data-reveal style={{ "--dh-reveal-delay": "80ms" }}>
            <h2 className="dh-h2">Our programs and services</h2>
            <div className="dh-prose">
              <p>
                We offer Psychiatric Rehabilitation Program (PRP), Outpatient
                Mental Health Clinic (OMHC), and Behavioral Support Services.
              </p>
              <p>
                Our experienced professionals help individuals achieve
                stability, independence, and improved quality of life.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3 — ACCREDITATION */}
      <section className="dh-section dh-section--tight" style={{ paddingTop: 0 }}>
        <div className="dh-container">
          <div className="about-accred" data-reveal>
            <img className="about-accred__seal" src={therapy3} alt="Joint Commission accreditation seal" loading="lazy" decoding="async" />
            <div>
              <span className="about-accred__tag">
                <ShieldCheck size={16} aria-hidden="true" />
                Joint Commission accredited
              </span>
              <h2 className="dh-h2">Joint Commission accreditation</h2>
              <div className="dh-prose">
                <p>
                  Dove Health has earned accreditation from The
                  Joint Commission, the nation's leading healthcare quality
                  organization.
                </p>
                <p>
                  This reflects our commitment to providing safe, high-quality
                  mental health services.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
