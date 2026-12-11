import { NavLink, useLocation } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { ChevronDown, Menu, X, CalendarCheck, Phone } from "lucide-react";
import logo from "../../assets/brand/dove-health-logo.svg";
import { EMPLOYEE_PORTAL_URL } from "../../employee/site";

const HEADER_CSS = `
  .dh-header {
    position: fixed;
    inset: 0 0 auto 0;
    z-index: 50;
    height: var(--dh-header-h);
    background: rgba(255, 255, 255, 0.97);
    border-bottom: 1px solid var(--dh-line);
    transition: height 0.45s var(--dh-ease-out), box-shadow 0.45s var(--dh-ease-out), background-color 0.3s;
  }

  @supports (backdrop-filter: blur(1px)) {
    .dh-header { background: rgba(255, 255, 255, 0.9); backdrop-filter: saturate(1.4) blur(14px); }
  }

  /* Compact once the page scrolls: shorter bar, smaller logo, a soft shadow. */
  .dh-header.is-scrolled { height: 76px; box-shadow: 0 10px 30px -24px rgba(15, 37, 64, 0.5); }
  .dh-header.is-open { height: var(--dh-header-h); background: #fff; }

  .dh-header__bar {
    height: 100%;
    max-width: calc(var(--dh-container-wide) + var(--dh-gutter) * 2);
    margin: 0 auto;
    padding: 0 var(--dh-gutter);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .dh-header__logo { display: flex; align-items: center; flex-shrink: 0; }

  /* Vector logo (SVG): sharp at every size; width follows the 2.12:1 artwork. */
  .dh-header__logo img {
    display: block;
    height: 68px;
    width: auto;
    max-width: none;
    user-select: none;
    transform-origin: left center;
    transition: transform 0.45s var(--dh-ease-out);
  }

  @media (min-width: 640px) { .dh-header__logo img { height: 78px; } }
  @media (min-width: 1280px) { .dh-header__logo img { height: 90px; } }
  @media (min-width: 1536px) { .dh-header__logo img { height: 100px; } }

  .dh-header.is-scrolled:not(.is-open) .dh-header__logo img { transform: scale(0.74); }
  @media (min-width: 1280px) { .dh-header.is-scrolled:not(.is-open) .dh-header__logo img { transform: scale(0.66); } }
  @media (min-width: 1536px) { .dh-header.is-scrolled:not(.is-open) .dh-header__logo img { transform: scale(0.6); } }

  /* Desktop navigation */
  .dh-nav {
    display: none;
    flex: 1;
    min-width: 0;
    height: 100%;
    align-items: center;
    justify-content: flex-end;
    gap: 2px;
  }

  @media (min-width: 1280px) { .dh-nav { display: flex; } }
  @media (min-width: 1536px) { .dh-nav { gap: 8px; } }

  .dh-nav > .relative { height: 100%; display: flex; align-items: center; }

  .dh-nav__item {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 100%;
    flex-shrink: 0;
    padding: 0 12px;
    border: 0;
    background: transparent;
    font-family: var(--dh-font-sans);
    font-size: 15px;
    font-weight: 500;
    white-space: nowrap;
    color: var(--dh-ink-2);
    text-decoration: none;
    cursor: pointer;
    transition: color 0.25s;
  }

  .dh-nav__item:hover { color: var(--dh-ink); }

  /* Underline grows from the centre; the active page keeps a brand-blue rule. */
  .dh-nav__item::after {
    content: "";
    position: absolute;
    left: 12px;
    right: 12px;
    bottom: -1px;
    height: 2px;
    background: var(--dh-line-strong);
    transform: scaleX(0);
    transition: transform 0.4s var(--dh-ease-out), background-color 0.25s;
  }

  .dh-nav__item:hover::after { transform: scaleX(1); }
  .dh-nav__item.is-active { color: var(--dh-ink); font-weight: 600; }
  .dh-nav__item.is-active::after { transform: scaleX(1); background: var(--dh-brand); }

  .dh-nav__item .chev { color: var(--dh-muted); transition: transform 0.35s var(--dh-ease-out); }
  .dh-nav__item[aria-expanded="true"] .chev { transform: rotate(180deg); }

  .dh-dropdown {
    position: absolute;
    top: calc(100% + 1px);
    left: 0;
    z-index: 50;
    width: 260px;
    padding: 10px;
    border: 1px solid var(--dh-line);
    border-top: 2px solid var(--dh-brand);
    border-radius: 0 0 var(--dh-radius-lg) var(--dh-radius-lg);
    background: #fff;
    box-shadow: 0 30px 50px -30px rgba(15, 37, 64, 0.4);
    transform-origin: top left;
    animation: dh-drop 0.32s var(--dh-ease-out);
  }

  @keyframes dh-drop {
    from { opacity: 0; transform: translateY(-6px) scale(0.98); }
    to { opacity: 1; transform: none; }
  }

  .dh-dropdown__link {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 11px 12px;
    border-radius: var(--dh-radius);
    font-size: 14.5px;
    font-weight: 500;
    white-space: nowrap;
    color: var(--dh-ink-2);
    text-decoration: none;
    transition: color 0.2s, background-color 0.2s;
  }

  .dh-dropdown__link::after {
    content: "→";
    font-size: 14px;
    color: var(--dh-brand);
    opacity: 0;
    transform: translateX(-6px);
    transition: opacity 0.25s, transform 0.35s var(--dh-ease-out);
  }

  .dh-dropdown__link:hover { color: var(--dh-ink); background: var(--dh-paper); }
  .dh-dropdown__link:hover::after { opacity: 1; transform: none; }
  .dh-dropdown__link.is-active { color: var(--dh-brand); font-weight: 600; background: var(--dh-sky-50); }

  .dh-header__cta { display: none; flex-shrink: 0; align-items: center; gap: 22px; margin-left: 16px; }
  @media (min-width: 1280px) { .dh-header__cta { display: flex; } }
  .dh-header__cta .dh-btn { min-height: 46px; padding: 0 20px; font-size: 14.5px; }

  .dh-header__phone {
    display: none;
    align-items: center;
    gap: 8px;
    font-size: 14.5px;
    font-weight: 600;
    color: var(--dh-ink);
    text-decoration: none;
    white-space: nowrap;
    transition: color 0.2s;
  }
  .dh-header__phone svg { color: var(--dh-dove); }
  .dh-header__phone:hover { color: var(--dh-brand); }
  @media (min-width: 1536px) { .dh-header__phone { display: inline-flex; } }

  /* Mobile */
  .dh-menu-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    height: 44px;
    padding: 0 14px;
    flex-shrink: 0;
    border: 1px solid var(--dh-line-strong);
    border-radius: var(--dh-radius);
    background: #fff;
    color: var(--dh-ink);
    font-family: var(--dh-font-sans);
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: border-color 0.2s, background-color 0.2s;
  }

  .dh-menu-btn:hover { border-color: var(--dh-ink); }
  @media (min-width: 1280px) { .dh-menu-btn { display: none; } }

  .dh-mobile {
    height: calc(100vh - var(--dh-header-h));
    height: calc(100dvh - var(--dh-header-h));
    overflow-y: auto;
    overscroll-behavior: contain;
    background: #fff;
    border-top: 1px solid var(--dh-line);
    animation: dh-sheet 0.45s var(--dh-ease-out);
  }

  @keyframes dh-sheet {
    from { opacity: 0; clip-path: inset(0 0 100% 0); }
    to { opacity: 1; clip-path: inset(0 0 0 0); }
  }

  @media (min-width: 1280px) { .dh-mobile { display: none; } }

  .dh-mobile__nav {
    max-width: 720px;
    margin: 0 auto;
    padding: 8px var(--dh-gutter) 28px;
    display: flex;
    flex-direction: column;
  }

  .dh-mobile__nav > * { animation: dh-mobile-item 0.5s var(--dh-ease-out) both; }
  .dh-mobile__nav > :nth-child(2) { animation-delay: 0.03s; }
  .dh-mobile__nav > :nth-child(3) { animation-delay: 0.06s; }
  .dh-mobile__nav > :nth-child(4) { animation-delay: 0.09s; }
  .dh-mobile__nav > :nth-child(5) { animation-delay: 0.12s; }
  .dh-mobile__nav > :nth-child(6) { animation-delay: 0.15s; }
  .dh-mobile__nav > :nth-child(7) { animation-delay: 0.18s; }
  .dh-mobile__nav > :nth-child(8) { animation-delay: 0.21s; }
  .dh-mobile__nav > :nth-child(n+9) { animation-delay: 0.24s; }

  @keyframes dh-mobile-item {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: none; }
  }

  .dh-mobile__nav > a.dh-mobile__link,
  .dh-mobile__nav > div { border-bottom: 1px solid var(--dh-line); }

  .dh-mobile__link {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding: 18px 2px;
    border: 0;
    background: transparent;
    font-family: var(--dh-font-serif);
    font-size: 23px;
    font-weight: 400;
    letter-spacing: -0.01em;
    color: var(--dh-ink);
    text-align: left;
    text-decoration: none;
    cursor: pointer;
  }

  .dh-mobile__link.is-active { color: var(--dh-brand); font-style: italic; }
  .dh-mobile__link .chev { color: var(--dh-muted); transition: transform 0.35s var(--dh-ease-out); }
  .dh-mobile__link[aria-expanded="true"] .chev { transform: rotate(180deg); }

  /* Sub-menus open smoothly (grid-row technique) and are inert while closed. */
  .dh-mobile__collapse { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 0.4s var(--dh-ease-out); }
  .dh-mobile__collapse.is-open { grid-template-rows: 1fr; }
  .dh-mobile__collapse > div { overflow: hidden; }

  .dh-mobile__sub { display: flex; flex-direction: column; padding: 0 0 12px 14px; border-left: 2px solid var(--dh-line); margin: 0 0 14px 2px; }
  .dh-mobile__sub .dh-dropdown__link { padding: 10px 12px; font-size: 15.5px; }

  .dh-mobile__cta { margin-top: 24px; }

  .dh-mobile__contact {
    display: grid;
    gap: 6px;
    margin-top: 22px;
    font-size: 14.5px;
    color: var(--dh-muted);
  }
  .dh-mobile__contact a { color: var(--dh-ink); font-weight: 600; text-decoration: none; }

  /* While the mobile menu is open, the floating chat / back-to-top buttons step aside. */
  body:has(.dh-mobile) .dh-chat__launcher,
  body:has(.dh-mobile) .dh-scroll-top { visibility: hidden; opacity: 0; pointer-events: none; }

  @media (prefers-reduced-motion: reduce) {
    .dh-mobile, .dh-mobile__nav > *, .dh-dropdown { animation: none !important; }
    .dh-header, .dh-header__logo img { transition: none; }
  }
`;

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [mobileDropdown, setMobileDropdown] = useState(null);
  const [isScrolled, setIsScrolled] = useState(false);

  const location = useLocation();
  const dropdownRef = useRef(null);
  const mobileMenuRef = useRef(null);

  // Track scroll for subtle header shadow enhancement
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Keep the page behind the open mobile menu from scrolling.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [menuOpen]);

  // Close menus on route change
  useEffect(() => {
    setMenuOpen(false);
    setOpenDropdown(null);
    setMobileDropdown(null);
  }, [location]);

  // Close desktop dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close mobile menu when clicking outside
  useEffect(() => {
    const handleClickOutsideMobile = (e) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutsideMobile);
      return () => document.removeEventListener("mousedown", handleClickOutsideMobile);
    }
  }, [menuOpen]);

  // Escape key closes whichever menu/dropdown is open
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === "Escape") {
        setOpenDropdown(null);
        setMenuOpen(false);
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, []);

  const toggleDropdown = (name) => setOpenDropdown(openDropdown === name ? null : name);
  const toggleMobileDropdown = (name) => setMobileDropdown(mobileDropdown === name ? null : name);

  const navItemClass = ({ isActive }) => `dh-nav__item${isActive ? " is-active" : ""}`;
  const dropdownItemClass = ({ isActive }) => `dh-dropdown__link${isActive ? " is-active" : ""}`;
  const dropdownTriggerClass = (isActivePath) => `dh-nav__item${isActivePath ? " is-active" : ""}`;
  const mobileLinkClass = ({ isActive }) => `dh-mobile__link${isActive ? " is-active" : ""}`;

  return (
    <header className={`dh-header${isScrolled ? " is-scrolled" : ""}${menuOpen ? " is-open" : ""}`}>
      <style>{HEADER_CSS}</style>

      <div className="dh-header__bar">
        {/* ── LOGO ── */}
        <NavLink to="/" aria-label="Dove Health - Home" className="dh-header__logo">
          {/* Wordmark is 1000x472 (~2.12:1): height drives size, width follows */}
          <img
            src={logo}
            alt="Dove Health"
            width={3951}
            height={1864}
            decoding="async"
            fetchPriority="high"
            draggable="false"
          />
        </NavLink>

        {/* ── DESKTOP NAV ── */}
        <nav ref={dropdownRef} className="dh-nav" aria-label="Main">
          <NavLink to="/" end className={navItemClass}>
            Home
          </NavLink>

          <NavLink to="/about-us" className={navItemClass}>
            About
          </NavLink>

          {/* Strategies Dropdown */}
          <div className="relative flex-shrink-0">
            <button
              onClick={() => toggleDropdown("strategies")}
              aria-haspopup="true"
              aria-expanded={openDropdown === "strategies"}
              className={dropdownTriggerClass(location.pathname.startsWith("/strategies"))}
            >
              Strategies
              <ChevronDown size={16} className="chev" />
            </button>

            {openDropdown === "strategies" && (
              <div className="dh-dropdown">
                <NavLink to="/strategies/personal-objective" className={dropdownItemClass}>
                  Personal Objective
                </NavLink>
                <NavLink to="/strategies/wellness-recovery" className={dropdownItemClass}>
                  Wellness Recovery
                </NavLink>
                <NavLink to="/strategies/doctor-visits" className={dropdownItemClass}>
                  Doctor Visits
                </NavLink>
              </div>
            )}
          </div>

          {/* Services Dropdown */}
          <div className="relative flex-shrink-0">
            <button
              onClick={() => toggleDropdown("services")}
              aria-haspopup="true"
              aria-expanded={openDropdown === "services"}
              className={dropdownTriggerClass(location.pathname.startsWith("/services"))}
            >
              Services
              <ChevronDown size={16} className="chev" />
            </button>

            {openDropdown === "services" && (
              <div className="dh-dropdown">
                <NavLink to="/services/omhc" className={dropdownItemClass}>
                  OMHC
                </NavLink>
                <NavLink to="/services/prp" className={dropdownItemClass}>
                  PRP
                </NavLink>
                <NavLink to="/services/family-counselling" className={dropdownItemClass}>
                  Family Counseling
                </NavLink>
                <NavLink to="/services/personal-counselling" className={dropdownItemClass}>
                  Personal Counseling
                </NavLink>
              </div>
            )}
          </div>

          <NavLink to="/treatment-recovery" className={navItemClass}>
            Treatment &amp; Recovery
          </NavLink>

          {/* <NavLink to="/meet-the-team" className={navItemClass}>
            Meet the Team
          </NavLink> */}

          <NavLink to="/resources" className={navItemClass}>
            Resources
          </NavLink>

          {/* The employee portal is its own site (Google sign-in). */}
          <a href={EMPLOYEE_PORTAL_URL} className="dh-nav__item">
            Employee
          </a>

        </nav>

        {/* ── CTA ── */}
        <div className="dh-header__cta">
          <a href="tel:+14109882335" className="dh-header__phone">
            <Phone size={16} aria-hidden="true" />
            (410) 988-2335
          </a>
          <NavLink to="/book-appointment" className="dh-btn dh-btn--primary">
            Book Appointment
          </NavLink>
        </div>

        {/* ── MOBILE MENU BUTTON ── */}
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="dh-menu-btn"
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
          <span aria-hidden="true">{menuOpen ? "Close" : "Menu"}</span>
        </button>
      </div>

      {/* ── MOBILE MENU ── */}
      {menuOpen && (
        <div ref={mobileMenuRef} className="dh-mobile">
          <nav className="dh-mobile__nav" aria-label="Mobile">
            <NavLink to="/" end className={mobileLinkClass}>
              Home
            </NavLink>

            <NavLink to="/about-us" className={mobileLinkClass}>
              About
            </NavLink>

            {/* Mobile Strategies */}
            <div>
              <button
                onClick={() => toggleMobileDropdown("strategies")}
                aria-expanded={mobileDropdown === "strategies"}
                className="dh-mobile__link"
              >
                Strategies
                <ChevronDown size={18} className="chev" />
              </button>
              <div className={`dh-mobile__collapse${mobileDropdown === "strategies" ? " is-open" : ""}`} inert={mobileDropdown !== "strategies"}>
                <div>
                  <div className="dh-mobile__sub">
                  <NavLink to="/strategies/personal-objective" className={dropdownItemClass}>
                    Personal Objective
                  </NavLink>
                  <NavLink to="/strategies/wellness-recovery" className={dropdownItemClass}>
                    Wellness Recovery
                  </NavLink>
                  <NavLink to="/strategies/doctor-visits" className={dropdownItemClass}>
                    Doctor Visits
                  </NavLink>
                  </div>
                </div>
              </div>
            </div>

            {/* Mobile Services */}
            <div>
              <button
                onClick={() => toggleMobileDropdown("services")}
                aria-expanded={mobileDropdown === "services"}
                className="dh-mobile__link"
              >
                Services
                <ChevronDown size={18} className="chev" />
              </button>
              <div className={`dh-mobile__collapse${mobileDropdown === "services" ? " is-open" : ""}`} inert={mobileDropdown !== "services"}>
                <div>
                  <div className="dh-mobile__sub">
                  <NavLink to="/services/omhc" className={dropdownItemClass}>
                    OMHC
                  </NavLink>
                  <NavLink to="/services/prp" className={dropdownItemClass}>
                    PRP
                  </NavLink>
                  <NavLink to="/services/family-counselling" className={dropdownItemClass}>
                    Family Counseling
                  </NavLink>
                  <NavLink to="/services/personal-counselling" className={dropdownItemClass}>
                    Personal Counseling
                  </NavLink>
                  </div>
                </div>
              </div>
            </div>

            <NavLink to="/treatment-recovery" className={mobileLinkClass}>
              Treatment &amp; Recovery
            </NavLink>

            {/* <NavLink to="/meet-the-team" className={mobileLinkClass}>
              Meet the Team
            </NavLink> */}

            <NavLink to="/resources" className={mobileLinkClass}>
              Resources
            </NavLink>

            <a href={EMPLOYEE_PORTAL_URL} className="dh-mobile__link">
              Employee
            </a>

            <NavLink to="/contact-us" className={mobileLinkClass}>
              Contact
            </NavLink>

            <NavLink to="/book-appointment" className="dh-btn dh-btn--primary dh-btn--block dh-mobile__cta">
              <CalendarCheck size={18} />
              Book Appointment
            </NavLink>

            <p className="dh-mobile__contact">
              <span>Call us</span>
              <a href="tel:+14109882335">+1 (410) 988-2335</a>
            </p>
          </nav>
        </div>
      )}
    </header>
  );
}
