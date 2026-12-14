const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/EmployeeApp-BodpKkCT.js","assets/client-CpVb-17_.js","assets/react-B0SUeHDs.js","assets/qrEncoder-DRapHanh.js","assets/icons-qMjrNI-J.js"])))=>i.map(i=>d[i]);
import{j as n,_ as qo,R as Uo}from"./client-CpVb-17_.js";import{r as f,u as Ct,N as A,L as z,R as $o,a as H,b as pn,B as mn}from"./react-B0SUeHDs.js";import{C as Pe,P as ke,X as Qt,M as Yo,a as Go,F as Ko,I as Xo,b as Zo,c as Pi,d as Ni,S as ei,R as Jo,e as Ci,f as Qo,E as er,g as At,h as tr,i as Ai,j as ir,k as ct,l as nr,m as sr,H as ar,A as or,U as Hs,L as fn,n as rr,o as lr,B as cr,p as dr,q as hr,r as ur,s as pr}from"./icons-qMjrNI-J.js";function mr(e){f.useEffect(()=>{const t=document.documentElement;if(!("IntersectionObserver"in window)){document.querySelectorAll("[data-reveal]").forEach(a=>a.classList.add("is-visible"));return}t.classList.add("dh-reveal-ready");const i=new IntersectionObserver(a=>{a.forEach(r=>{r.isIntersecting&&(r.target.classList.add("is-visible"),i.unobserve(r.target))})},{rootMargin:"0px 0px -6% 0px",threshold:0}),s=requestAnimationFrame(()=>{document.querySelectorAll("[data-reveal]:not(.is-visible)").forEach(a=>i.observe(a))});return()=>{cancelAnimationFrame(s),i.disconnect()}},[e])}const fr="/assets/dove-health-logo-BjiiH9bg.svg",Ye="https://employee.dovehealthservices.com".replace(/\/+$/,""),$p="https://dovehealthservices.com".replace(/\/+$/,"");function gr(e=window.location.hostname){let t="";try{t=new URL(Ye).hostname}catch{}return e===t||e.startsWith("employee.")}const vr=`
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
`;function yr(){const[e,t]=f.useState(!1),[i,s]=f.useState(null),[a,r]=f.useState(null),[o,l]=f.useState(!1),c=Ct(),d=f.useRef(null),h=f.useRef(null);f.useEffect(()=>{const v=()=>l(window.scrollY>10);return v(),window.addEventListener("scroll",v,{passive:!0}),()=>window.removeEventListener("scroll",v)},[]),f.useEffect(()=>{if(!e)return;const v=document.body.style.overflow;return document.body.style.overflow="hidden",()=>{document.body.style.overflow=v}},[e]),f.useEffect(()=>{t(!1),s(null),r(null)},[c]),f.useEffect(()=>{const v=w=>{d.current&&!d.current.contains(w.target)&&s(null)};return document.addEventListener("mousedown",v),()=>document.removeEventListener("mousedown",v)},[]),f.useEffect(()=>{const v=w=>{h.current&&!h.current.contains(w.target)&&t(!1)};if(e)return document.addEventListener("mousedown",v),()=>document.removeEventListener("mousedown",v)},[e]),f.useEffect(()=>{const v=w=>{w.key==="Escape"&&(s(null),t(!1))};return document.addEventListener("keydown",v),()=>document.removeEventListener("keydown",v)},[]);const u=v=>s(i===v?null:v),p=v=>r(a===v?null:v),m=({isActive:v})=>`dh-nav__item${v?" is-active":""}`,g=({isActive:v})=>`dh-dropdown__link${v?" is-active":""}`,x=v=>`dh-nav__item${v?" is-active":""}`,y=({isActive:v})=>`dh-mobile__link${v?" is-active":""}`;return n.jsxs("header",{className:`dh-header${o?" is-scrolled":""}${e?" is-open":""}`,children:[n.jsx("style",{children:vr}),n.jsxs("div",{className:"dh-header__bar",children:[n.jsx(A,{to:"/","aria-label":"Dove Health - Home",className:"dh-header__logo",children:n.jsx("img",{src:fr,alt:"Dove Health",width:3951,height:1864,decoding:"async",fetchPriority:"high",draggable:"false"})}),n.jsxs("nav",{ref:d,className:"dh-nav","aria-label":"Main",children:[n.jsx(A,{to:"/",end:!0,className:m,children:"Home"}),n.jsx(A,{to:"/about-us",className:m,children:"About"}),n.jsxs("div",{className:"relative flex-shrink-0",children:[n.jsxs("button",{onClick:()=>u("strategies"),"aria-haspopup":"true","aria-expanded":i==="strategies",className:x(c.pathname.startsWith("/strategies")),children:["Strategies",n.jsx(Pe,{size:16,className:"chev"})]}),i==="strategies"&&n.jsxs("div",{className:"dh-dropdown",children:[n.jsx(A,{to:"/strategies/personal-objective",className:g,children:"Personal Objective"}),n.jsx(A,{to:"/strategies/wellness-recovery",className:g,children:"Wellness Recovery"}),n.jsx(A,{to:"/strategies/doctor-visits",className:g,children:"Doctor Visits"})]})]}),n.jsxs("div",{className:"relative flex-shrink-0",children:[n.jsxs("button",{onClick:()=>u("services"),"aria-haspopup":"true","aria-expanded":i==="services",className:x(c.pathname.startsWith("/services")),children:["Services",n.jsx(Pe,{size:16,className:"chev"})]}),i==="services"&&n.jsxs("div",{className:"dh-dropdown",children:[n.jsx(A,{to:"/services/omhc",className:g,children:"OMHC"}),n.jsx(A,{to:"/services/prp",className:g,children:"PRP"}),n.jsx(A,{to:"/services/family-counselling",className:g,children:"Family Counseling"}),n.jsx(A,{to:"/services/personal-counselling",className:g,children:"Personal Counseling"})]})]}),n.jsx(A,{to:"/treatment-recovery",className:m,children:"Treatment & Recovery"}),n.jsx(A,{to:"/resources",className:m,children:"Resources"}),n.jsx("a",{href:Ye,className:"dh-nav__item",children:"Employee"})]}),n.jsxs("div",{className:"dh-header__cta",children:[n.jsxs("a",{href:"tel:+14109882335",className:"dh-header__phone",children:[n.jsx(ke,{size:16,"aria-hidden":"true"}),"(410) 988-2335"]}),n.jsx(A,{to:"/book-appointment",className:"dh-btn dh-btn--primary",children:"Book Appointment"})]}),n.jsxs("button",{onClick:()=>t(!e),className:"dh-menu-btn","aria-label":"Toggle menu","aria-expanded":e,children:[e?n.jsx(Qt,{size:20}):n.jsx(Yo,{size:20}),n.jsx("span",{"aria-hidden":"true",children:e?"Close":"Menu"})]})]}),e&&n.jsx("div",{ref:h,className:"dh-mobile",children:n.jsxs("nav",{className:"dh-mobile__nav","aria-label":"Mobile",children:[n.jsx(A,{to:"/",end:!0,className:y,children:"Home"}),n.jsx(A,{to:"/about-us",className:y,children:"About"}),n.jsxs("div",{children:[n.jsxs("button",{onClick:()=>p("strategies"),"aria-expanded":a==="strategies",className:"dh-mobile__link",children:["Strategies",n.jsx(Pe,{size:18,className:"chev"})]}),n.jsx("div",{className:`dh-mobile__collapse${a==="strategies"?" is-open":""}`,inert:a!=="strategies",children:n.jsx("div",{children:n.jsxs("div",{className:"dh-mobile__sub",children:[n.jsx(A,{to:"/strategies/personal-objective",className:g,children:"Personal Objective"}),n.jsx(A,{to:"/strategies/wellness-recovery",className:g,children:"Wellness Recovery"}),n.jsx(A,{to:"/strategies/doctor-visits",className:g,children:"Doctor Visits"})]})})})]}),n.jsxs("div",{children:[n.jsxs("button",{onClick:()=>p("services"),"aria-expanded":a==="services",className:"dh-mobile__link",children:["Services",n.jsx(Pe,{size:18,className:"chev"})]}),n.jsx("div",{className:`dh-mobile__collapse${a==="services"?" is-open":""}`,inert:a!=="services",children:n.jsx("div",{children:n.jsxs("div",{className:"dh-mobile__sub",children:[n.jsx(A,{to:"/services/omhc",className:g,children:"OMHC"}),n.jsx(A,{to:"/services/prp",className:g,children:"PRP"}),n.jsx(A,{to:"/services/family-counselling",className:g,children:"Family Counseling"}),n.jsx(A,{to:"/services/personal-counselling",className:g,children:"Personal Counseling"})]})})})]}),n.jsx(A,{to:"/treatment-recovery",className:y,children:"Treatment & Recovery"}),n.jsx(A,{to:"/resources",className:y,children:"Resources"}),n.jsx("a",{href:Ye,className:"dh-mobile__link",children:"Employee"}),n.jsx(A,{to:"/contact-us",className:y,children:"Contact"}),n.jsxs(A,{to:"/book-appointment",className:"dh-btn dh-btn--primary dh-btn--block dh-mobile__cta",children:[n.jsx(Go,{size:18}),"Book Appointment"]}),n.jsxs("p",{className:"dh-mobile__contact",children:[n.jsx("span",{children:"Call us"}),n.jsx("a",{href:"tel:+14109882335",children:"+1 (410) 988-2335"})]})]})})]})}const xr="/assets/dove-health-logo-reversed-BUiRblda.svg",br=["/services/","/strategies/","/treatment-recovery","/resources","/book-appointment","/contact-us","/employee"];function wr(){const{pathname:e}=Ct(),t=!br.some(i=>e.startsWith(i));return n.jsxs("footer",{className:"dove-footer",children:[n.jsx("style",{children:`
        .dove-footer {
          position: relative;
          overflow: hidden;
          isolation: isolate;
          background: var(--dh-night);
          color: rgba(255, 255, 255, 0.7);
        }
        .dove-footer-mark {
          position: absolute;
          z-index: -1;
          left: -60px;
          bottom: -90px;
          width: clamp(260px, 30vw, 440px);
          opacity: 0.045;
          background-color: #fff;
        }
        /* Closing call to action */
        .dove-footer-cta {
          max-width: calc(var(--dh-container-wide) + var(--dh-gutter) * 2);
          margin: 0 auto;
          padding: clamp(56px, 7vw, 96px) var(--dh-gutter) clamp(44px, 5vw, 64px);
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          gap: 28px 64px;
          align-items: end;
          border-bottom: 1px solid rgba(255, 255, 255, 0.12);
        }
        @media (min-width: 960px) { .dove-footer-cta { grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); } }
        .dove-footer-cta .dh-kicker { color: #9fbad6; }
        .dove-footer-cta__title {
          margin: 0;
          max-width: 18ch;
          font-family: var(--dh-font-serif);
          font-size: clamp(2rem, 1.4rem + 2vw, 3.25rem);
          font-weight: 400;
          line-height: 1.05;
          letter-spacing: -0.022em;
          color: #fff;
          text-wrap: balance;
        }
        .dove-footer-cta__title em { font-style: italic; color: #c9d7e6; }
        .dove-footer-cta__actions { display: flex; flex-wrap: wrap; gap: 12px; }
        @media (min-width: 960px) { .dove-footer-cta__actions { justify-content: flex-end; } }

        .dove-footer-topline { display: none; }

        .dove-footer-grid {
          max-width: calc(var(--dh-container-wide) + var(--dh-gutter) * 2);
          margin: 0 auto;
          padding: clamp(48px, 6vw, 80px) var(--dh-gutter) clamp(48px, 6vw, 72px);
          display: grid;
          grid-template-columns: minmax(0, 4fr) minmax(0, 2fr) minmax(0, 2fr) minmax(0, 3fr);
          gap: 48px clamp(32px, 4vw, 64px);
        }

        @media (max-width: 1024px) { .dove-footer-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 560px) { .dove-footer-grid { grid-template-columns: minmax(0, 1fr); gap: 40px; } }

        .dove-footer-brand-row { margin-bottom: 26px; }
        .dove-footer-logo-box { display: inline-block; }

        .dove-footer-logo-box img {
          display: block;
          height: 84px;
          width: auto;
          max-width: 100%;
        }

        @media (max-width: 560px) { .dove-footer-logo-box img { height: 72px; } }

        .dove-footer-desc {
          max-width: 36ch;
          margin: 0 0 30px;
          font-size: 15px;
          line-height: 1.7;
          color: rgba(255, 255, 255, 0.66);
        }

        .dove-footer-socials { display: flex; gap: 8px; }

        .dove-icon-chip {
          width: 38px;
          height: 38px;
          flex-shrink: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(255, 255, 255, 0.22);
          border-radius: var(--dh-radius);
          color: #fff;
          transition: background-color 0.2s, border-color 0.2s, color 0.2s;
        }

        a.dove-icon-chip:hover { background: #fff; border-color: #fff; color: var(--dh-night); }

        .dove-footer-heading {
          margin: 4px 0 22px;
          padding-bottom: 14px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.14);
          font-size: 13px;
          font-weight: 600;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #fff;
        }

        .dove-footer-heading .bar { display: none; }

        .dove-footer-links { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }

        .dove-footer-links a {
          font-size: 15px;
          color: rgba(255, 255, 255, 0.72);
          text-decoration: none;
          transition: color 0.2s;
        }

        .dove-footer-links a {
          background: linear-gradient(currentColor, currentColor) left bottom / 0% 1px no-repeat;
          padding-bottom: 2px;
          transition: color 0.2s, background-size 0.4s var(--dh-ease-out);
        }
        .dove-footer-links a:hover { color: #fff; background-size: 100% 1px; }

        .dove-footer-contact { display: grid; gap: 14px; }

        .dove-contact-row {
          display: grid;
          grid-template-columns: 20px minmax(0, 1fr);
          gap: 12px;
          align-items: start;
          color: rgba(255, 255, 255, 0.78);
          text-decoration: none;
          transition: color 0.2s;
        }

        .dove-contact-row:hover { color: #fff; }

        .dove-contact-row .dove-icon-chip {
          width: 20px;
          height: 22px;
          border: 0;
          border-radius: 0;
          color: #9fbad6;
          background: transparent;
        }

        .dove-contact-row span {
          min-width: 0;
          font-size: 15px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        .dove-footer-bottom { border-top: 1px solid rgba(255, 255, 255, 0.12); }

        .dove-footer-bottom-inner {
          max-width: calc(var(--dh-container-wide) + var(--dh-gutter) * 2);
          margin: 0 auto;
          padding: 24px var(--dh-gutter) 28px;
          display: flex;
          flex-wrap: wrap;
          align-items: flex-end;
          justify-content: space-between;
          gap: 12px 24px;
        }

        .dove-footer-bottom-inner p { margin: 0; font-size: 13.5px; color: rgba(255, 255, 255, 0.55); }

        .dove-footer-bottom-inner .dove-footer-legal {
          margin-top: 4px;
          font-size: 12px;
          letter-spacing: 0.02em;
          color: rgba(255, 255, 255, 0.4);
        }

        .dove-footer-bottom-inner a { font-weight: 600; color: rgba(255, 255, 255, 0.8); text-decoration: none; }
        .dove-footer-bottom-inner a:hover { color: #fff; text-decoration: underline; }
      `}),n.jsx("div",{className:"dove-footer-topline"}),n.jsx("span",{className:"dh-dove-mark dove-footer-mark","aria-hidden":"true"}),t&&n.jsxs("div",{className:"dove-footer-cta",children:[n.jsxs("div",{children:[n.jsx("p",{className:"dh-kicker",children:"Dove Health · Baltimore, Maryland"}),n.jsxs("h2",{className:"dove-footer-cta__title",children:["Book an appointment or talk with our ",n.jsx("em",{children:"care team"}),"."]})]}),n.jsxs("div",{className:"dove-footer-cta__actions",children:[n.jsx(z,{to:"/book-appointment",className:"dh-btn dh-btn--light",children:"Book Appointment"}),n.jsxs("a",{href:"tel:+14109882335",className:"dh-btn dh-btn--outline-light",children:[n.jsx(ke,{size:16,"aria-hidden":"true"}),"+1 (410) 988-2335"]})]})]}),n.jsxs("div",{className:"dove-footer-grid",children:[n.jsxs("div",{children:[n.jsx("div",{className:"dove-footer-brand-row",children:n.jsx("div",{className:"dove-footer-logo-box",children:n.jsx("img",{src:xr,alt:"Dove Health",width:3951,height:1864,loading:"lazy",decoding:"async"})})}),n.jsx("p",{className:"dove-footer-desc",children:"Trusted outpatient mental healthcare services providing OMHC, PRP, and counseling support with compassion and excellence."}),n.jsxs("div",{className:"dove-footer-socials",children:[n.jsx("a",{href:"https://www.facebook.com/DovehealthcareServices",target:"_blank",rel:"noopener noreferrer","aria-label":"Dove Health on Facebook",className:"dove-icon-chip",children:n.jsx(Ko,{size:17})}),n.jsx("a",{href:"https://www.instagram.com/dovehealthcaremd",target:"_blank",rel:"noopener noreferrer","aria-label":"Dove Health on Instagram",className:"dove-icon-chip",children:n.jsx(Xo,{size:17})}),n.jsx("a",{href:"https://x.com/dovehealth_md",target:"_blank",rel:"noopener noreferrer","aria-label":"Dove Health on X",className:"dove-icon-chip",children:n.jsx("svg",{viewBox:"0 0 24 24",width:"16",height:"16",fill:"currentColor",children:n.jsx("path",{d:"M18.901 1H22L14.62 9.21L23 23H16.42L11.09 15.62L4.9 23H1.8L9.69 14.07L1.7 1H8.42L13.24 7.7L18.901 1Z"})})})]})]}),n.jsxs("div",{children:[n.jsxs("h4",{className:"dove-footer-heading",children:[n.jsx("span",{className:"bar"}),"Quick links"]}),n.jsxs("ul",{className:"dove-footer-links",children:[n.jsx("li",{children:n.jsx(z,{to:"/",children:"Home"})}),n.jsx("li",{children:n.jsx(z,{to:"/about-us",children:"About us"})}),n.jsx("li",{children:n.jsx(z,{to:"/resources",children:"Resources"})}),n.jsx("li",{children:n.jsx(z,{to:"/contact-us",children:"Contact"})}),n.jsx("li",{children:n.jsx(z,{to:"/faq",children:"FAQs"})}),n.jsx("li",{children:n.jsx("a",{href:"https://pdf.ac/MhJMWzQID",target:"_blank",rel:"noopener noreferrer",children:"Consent forms PRP"})})]})]}),n.jsxs("div",{children:[n.jsxs("h4",{className:"dove-footer-heading",children:[n.jsx("span",{className:"bar"}),"Services"]}),n.jsxs("ul",{className:"dove-footer-links",children:[n.jsx("li",{children:n.jsx(z,{to:"/services/omhc",children:"OMHC services"})}),n.jsx("li",{children:n.jsx(z,{to:"/services/prp",children:"PRP program"})}),n.jsx("li",{children:n.jsx(z,{to:"/services/family-counselling",children:"Family counseling"})}),n.jsx("li",{children:n.jsx(z,{to:"/services/personal-counselling",children:"Personal counseling"})})]})]}),n.jsxs("div",{children:[n.jsxs("h4",{className:"dove-footer-heading",children:[n.jsx("span",{className:"bar"}),"Contact"]}),n.jsxs("div",{className:"dove-footer-contact",children:[n.jsxs("a",{href:"tel:+14109882335",className:"dove-contact-row",children:[n.jsx("div",{className:"dove-icon-chip",children:n.jsx(ke,{size:17})}),n.jsx("span",{children:"+1 (410) 988-2335"})]}),n.jsxs("a",{href:"fax:4105586722",className:"dove-contact-row",children:[n.jsx("div",{className:"dove-icon-chip",children:n.jsx(Zo,{size:17})}),n.jsx("span",{children:"Fax: 410-558-6722"})]}),n.jsxs("a",{href:"mailto:careteam@dovehealthservices.com",className:"dove-contact-row",children:[n.jsx("div",{className:"dove-icon-chip",children:n.jsx(Pi,{size:17})}),n.jsx("span",{children:"careteam@dovehealthservices.com"})]}),n.jsxs("a",{href:"https://www.google.com/maps?q=2101+St+Paul+St,+Baltimore+MD+21218",target:"_blank",rel:"noopener noreferrer",className:"dove-contact-row",children:[n.jsx("div",{className:"dove-icon-chip",children:n.jsx(Ni,{size:17})}),n.jsx("span",{children:"2101 St Paul St, 1st FL, Baltimore MD 21218"})]})]})]})]}),n.jsx("div",{className:"dove-footer-bottom",children:n.jsxs("div",{className:"dove-footer-bottom-inner",children:[n.jsxs("div",{className:"dove-footer-legal-block",children:[n.jsxs("p",{children:["© ",new Date().getFullYear()," Dove Health. All rights reserved."]}),n.jsx("p",{className:"dove-footer-legal",children:"Dove Healthcare Services, LLC dba Dove Health"})]}),n.jsxs("p",{children:["Designed and developed by "," ",n.jsx("a",{href:"https://www.webieapp.com",target:"_blank",rel:"noopener noreferrer",children:"WebieApp Solutions LLC"})]})]})})]})}const jr=`
  .dh-notice {
    background: var(--dh-crisis-50);
    border-top: 3px solid var(--dh-crisis);
  }

  .dh-notice__panel {
    max-width: calc(var(--dh-container-wide) + var(--dh-gutter) * 2);
    margin: 0 auto;
    padding: clamp(28px, 4vw, 44px) var(--dh-gutter);
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 24px 64px;
    align-items: center;
  }

  @media (min-width: 900px) {
    .dh-notice__panel { grid-template-columns: minmax(0, 1fr) auto; }
  }

  .dh-notice__message { display: flex; align-items: flex-start; gap: 16px; }

  .dh-notice__icon { flex-shrink: 0; padding-top: 2px; color: var(--dh-crisis); }

  .dh-notice__title {
    margin: 0 0 6px;
    font-size: 1.12rem;
    font-weight: 700;
    letter-spacing: -0.015em;
    color: var(--dh-crisis-700);
  }

  .dh-notice__text {
    margin: 0;
    max-width: 66ch;
    font-size: 15px;
    line-height: 1.65;
    color: var(--dh-ink-2);
  }

  .dh-notice__numbers { display: flex; margin: 0; }

  .dh-notice__number { padding: 0 32px; }
  .dh-notice__number:first-child { padding-left: 0; }
  .dh-notice__number + .dh-notice__number { border-left: 1px solid rgba(180, 35, 24, 0.25); }

  .dh-notice__number dt {
    font-size: 2rem;
    font-weight: 700;
    line-height: 1;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
    color: var(--dh-crisis);
  }

  .dh-notice__number dd {
    margin: 6px 0 0;
    font-size: 13px;
    font-weight: 600;
    color: var(--dh-ink-2);
  }

  @media (max-width: 899px) {
    .dh-notice__numbers { padding-left: 38px; }
  }

  @media (max-width: 420px) {
    .dh-notice__number { padding: 0 20px; }
  }
`;function _r(){return n.jsxs("aside",{className:"dh-notice","aria-labelledby":"dh-notice-title",children:[n.jsx("style",{children:jr}),n.jsxs("div",{className:"dh-notice__panel",children:[n.jsxs("div",{className:"dh-notice__message",children:[n.jsx("span",{className:"dh-notice__icon","aria-hidden":"true",children:n.jsx(ei,{size:22})}),n.jsxs("div",{children:[n.jsx("h2",{id:"dh-notice-title",className:"dh-notice__title",children:"Need immediate assistance?"}),n.jsx("p",{className:"dh-notice__text",children:"If you are experiencing a medical emergency, call 911 immediately. For mental health crisis support, call or text 988. You are not alone. Trained counselors are available 24/7 — reach out any time, day or night."})]})]}),n.jsxs("dl",{className:"dh-notice__numbers",children:[n.jsxs("div",{className:"dh-notice__number",children:[n.jsx("dt",{children:"911"}),n.jsx("dd",{children:"Medical emergency"})]}),n.jsxs("div",{className:"dh-notice__number",children:[n.jsx("dt",{children:"988"}),n.jsx("dd",{children:"Mental health crisis"})]})]})]})]})}function kr(){const{pathname:e}=Ct();return f.useEffect(()=>{window.scrollTo(0,0)},[e]),null}function Sr({threshold:e=250,bottom:t="4rem",right:i="1.25rem",size:s=48,ariaLabel:a="Scroll to top"}){const[r,o]=f.useState(!1);f.useEffect(()=>{function d(){window.scrollY>e?o(!0):o(!1)}return d(),window.addEventListener("scroll",d,{passive:!0}),()=>window.removeEventListener("scroll",d)},[e]);function l(){window.scrollTo({top:0,behavior:"smooth"})}const c={position:"fixed",right:i,bottom:t,zIndex:9999};return n.jsx("div",{className:"dh-scroll-top",style:c,"aria-hidden":!r,children:n.jsx("button",{onClick:l,"aria-label":a,title:a,className:`flex items-center justify-center rounded-full shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 transition transform-gpu ${r?"opacity-100 scale-100":"opacity-0 scale-75 pointer-events-none"}`,style:{width:s,height:s,background:"var(--dh-brand)",color:"white",boxShadow:"0 14px 30px -12px rgba(11, 64, 119, 0.6)"},children:n.jsx("svg",{xmlns:"http://www.w3.org/2000/svg",fill:"none",viewBox:"0 0 24 24",strokeWidth:2,stroke:"currentColor",style:{width:s*.5,height:s*.5},"aria-hidden":"true",children:n.jsx("path",{strokeLinecap:"round",strokeLinejoin:"round",d:"M5 15l7-7 7 7"})})})})}function Y({size:e=16}){return n.jsx("svg",{className:"dh-arrow",width:e,height:e,viewBox:"0 0 24 24",fill:"none","aria-hidden":"true",children:n.jsx("path",{d:"M5 12h14M13 6l6 6-6 6",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round"})})}const be={phone:"+1 (410) 988-2335",fax:"410-558-6722",email:"careteam@dovehealthservices.com",address:"2101 St Paul St, 1st FL, Baltimore MD 21218",mapUrl:"https://www.google.com/maps?q=2101+St+Paul+St,+Baltimore+MD+21218"},Mi=[{key:"omhc",title:"Outpatient Mental Health Clinic (OMHC)",desc:"Comprehensive therapy and psychiatric services for adults and children focused on long-term emotional stability, structured treatment planning, and holistic mental health recovery support.",link:"/services/omhc"},{key:"prp",title:"Psychiatric Rehabilitation Program (PRP)",desc:"Structured rehabilitation services designed to build life skills, enhance independence, improve coping mechanisms, and promote sustainable personal development in daily living.",link:"/services/prp"},{key:"family",title:"Family Counseling",desc:"Guided therapeutic sessions that strengthen communication, resolve interpersonal conflicts, rebuild trust, and restore emotional harmony within families.",link:"/services/family-counselling"},{key:"personal",title:"Personal Counseling",desc:"Individualized therapy sessions tailored to emotional well-being, resilience building, trauma recovery, and long-term personal growth strategies.",link:"/services/personal-counselling"}],Tr="Dove Health is a certified outpatient mental health clinic in Maryland providing comprehensive OMHC services, Psychiatric Rehabilitation Programs, DUI education, and behavioral health support. Our evidence-based approach focuses on personalized care, long-term recovery, and empowering individuals to live stable and meaningful lives.",Pr="Dove Health has earned accreditation from The Joint Commission, the nation's leading healthcare quality organization.",Nr="To provide compassionate, high-quality behavioral healthcare that empowers individuals to live independent and fulfilling lives.",gn="If you are experiencing a medical emergency, call 911 immediately. For mental health crisis support, call or text 988.",Cr="You are not alone. Trained counselors are available 24/7 — reach out any time, day or night.",Ws=[{q:"What services does Dove Health provide?",a:"We offer Outpatient Mental Health Clinic (OMHC) services, a Psychiatric Rehabilitation Program (PRP), family counseling, personal counseling, and DUI education for adults and children across Maryland."},{q:"How do I schedule my first appointment?",a:"You can book directly through our Book Appointment page, call our office, or submit a request through the Contact Us form. Our team will follow up to confirm your intake."},{q:"Are your clinicians licensed and accredited?",a:"Yes. Dove Health (Dove Healthcare Services, LLC) is a certified outpatient mental health clinic approved by the Maryland Department of Behavioral Health Administration and accredited by The Joint Commission."},{q:"What is PRP and who is it for?",a:"The Psychiatric Rehabilitation Program helps individuals build life skills, independence, and coping strategies for sustainable daily functioning as part of long-term recovery."},{q:"Do you accept insurance?",a:"Coverage varies by plan. Contact our care team with your insurance details and we'll confirm what's accepted before your first visit."},{q:"What should I expect at my first visit?",a:"Your first visit includes an intake assessment with a clinician to understand your needs and goals, which helps us build a personalized treatment plan from there."},{q:"What if I'm in crisis right now?",a:"If you're experiencing a medical emergency, call 911. For a mental health crisis, call or text 988, available 24/7. Our office can also be reached directly during business hours."},{q:"Can family members be involved in treatment?",a:"Yes. We offer family counseling and encourage involving caregivers and loved ones where appropriate, since their support plays an important role in recovery."}],ti=[{id:"conditions",name:"Understanding Mental Health Conditions",description:"Learn about common mental health conditions and how they affect daily life.",icon:"🧠"},{id:"symptoms",name:"Signs & Symptoms",description:"Recognize warning signs of depression, anxiety, trauma, and other conditions.",icon:"⚠️"},{id:"prevention",name:"Suicide Prevention & Crisis",description:"Resources for suicide prevention awareness and immediate crisis support.",icon:"❤️"},{id:"struggling",name:"What to Do If You're Struggling",description:"Practical steps to take when facing emotional challenges or mental health crises.",icon:"🤝"},{id:"recovery",name:"Recovery & Wellness",description:"Evidence-based strategies and guidance for healing and long-term wellness.",icon:"🌟"}],Ar=[{id:1,category:"conditions",title:"Understanding Depression",description:"What depression is and how it affects people",content:`Depression is more than just feeling sad or having a bad day. It's a medical condition that affects how you think, feel, and function in daily life.

What is Depression?
Clinical depression (major depressive disorder) is persistent sadness, hopelessness, and loss of interest in activities you once enjoyed. It's not weakness or something you can "snap out of"—it's a treatable medical condition.

Common Signs Include:
- Persistent sadness or empty mood
- Loss of interest in hobbies or activities
- Sleep disturbances (too much or too little)
- Appetite changes
- Increased fatigue or loss of energy
- Difficulty concentrating
- Feelings of worthlessness or guilt
- Thoughts of death or suicide

How It Affects You:
Depression doesn't just impact your emotions—it affects your physical health, relationships, work, and overall quality of life. You might struggle to get out of bed, maintain relationships, or complete daily tasks.

The Good News:
Depression is highly treatable. With proper support—including therapy, medication, lifestyle changes, and professional care—people with depression recover and go on to lead fulfilling lives.

Treatment Options:
- Therapy (CBT, talk therapy, family therapy)
- Medication (antidepressants)
- Lifestyle changes (exercise, sleep, nutrition)
- Social support and community connection
- Professional mental health services

If you're experiencing depression, reaching out for help is the first step toward recovery.`},{id:2,category:"conditions",title:"Understanding Anxiety Disorders",description:"Types of anxiety and how anxiety affects the body and mind",content:`Anxiety is a normal human emotion, but when it becomes overwhelming and persistent, it can develop into an anxiety disorder.

What is an Anxiety Disorder?
Anxiety disorders involve intense, excessive worry that interferes with daily life. Unlike normal worry, anxiety disorders cause physical symptoms and can be debilitating.

Types of Anxiety Disorders:
- Generalized Anxiety Disorder (GAD): Persistent worry about many aspects of life
- Panic Disorder: Sudden, intense episodes of fear with physical symptoms
- Social Anxiety: Fear of social situations and being judged by others
- Specific Phobias: Extreme fear of specific objects or situations
- Post-Traumatic Stress Disorder (PTSD): Anxiety triggered by trauma

Physical Symptoms:
- Racing heart or chest pain
- Shortness of breath
- Sweating or trembling
- Dizziness or lightheadedness
- Stomach issues
- Insomnia or sleep problems

Emotional Symptoms:
- Constant worry or dread
- Difficulty concentrating
- Irritability
- Restlessness
- Feeling on edge

Treatment Approaches:
- Cognitive Behavioral Therapy (CBT) - highly effective
- Mindfulness and relaxation techniques
- Medication when recommended
- Lifestyle modifications (exercise, sleep, reducing caffeine)
- Professional counseling and support

Anxiety is treatable. With proper help, you can learn to manage symptoms and regain control of your life.`},{id:3,category:"conditions",title:"Understanding Trauma & PTSD",description:"How traumatic experiences affect mental and physical health",content:`Trauma can result from experiencing or witnessing terrifying events. PTSD (Post-Traumatic Stress Disorder) develops when trauma leaves lasting psychological effects.

What is Trauma?
A traumatic event is one that threatens your safety or the safety of others. Common traumas include:
- Violence or abuse
- Accidents or serious injuries
- Loss of a loved one
- Natural disasters
- Combat or military service
- Childhood trauma

PTSD Symptoms:
- Intrusive memories or flashbacks
- Nightmares
- Avoidance of trauma-related triggers
- Emotional numbness
- Hypervigilance (feeling constantly on alert)
- Irritability or aggression
- Risky or self-destructive behavior
- Difficulty sleeping

How Trauma Affects You:
Trauma can impact every area of life—relationships, work, physical health, and emotional well-being. Many trauma survivors feel isolated, ashamed, or misunderstood.

Recovery is Possible:
Trauma-informed therapy, particularly evidence-based approaches like:
- Trauma-Focused Cognitive Behavioral Therapy (TF-CBT)
- Eye Movement Desensitization and Reprocessing (EMDR)
- Mindfulness-based approaches
- Group therapy with other survivors

With professional support, survivors can process trauma, reduce symptoms, and rebuild their lives.`},{id:4,category:"conditions",title:"Understanding Bipolar Disorder",description:"Mood episodes and living with bipolar disorder",content:`Bipolar disorder is a mental health condition characterized by extreme mood swings between high (manic or hypomanic) and low (depressive) episodes.

What is Bipolar Disorder?
Unlike typical mood changes, bipolar episodes are intense, last days or weeks, and significantly impact functioning. There are different types:
- Bipolar I: Includes full manic episodes
- Bipolar II: Includes hypomanic (less severe) episodes and depression

Manic/Hypomanic Symptoms:
- Increased energy and decreased need for sleep
- Racing thoughts and rapid speech
- Grandiosity or inflated self-esteem
- Risky behavior (spending, substance use, reckless driving)
- Irritability or aggression
- Inability to focus

Depressive Symptoms:
- Persistent sadness
- Loss of interest in activities
- Fatigue
- Feelings of worthlessness
- Difficulty concentrating
- Sleep disturbances
- Thoughts of death or suicide

Living with Bipolar Disorder:
Management typically includes:
- Medication: Mood stabilizers are essential
- Therapy: Individual and family therapy
- Lifestyle stability: Regular sleep, exercise, stress management
- Monitoring: Tracking mood changes
- Professional support: Regular check-ins with mental health providers

Bipolar disorder is manageable with proper treatment. Many people with bipolar disorder live full, productive lives with stable moods and strong relationships.`},{id:5,category:"symptoms",title:"Signs of Depression to Watch For",description:"How to recognize depression in yourself or others",content:`Early Warning Signs:
- Feeling sad, empty, or hopeless for more than two weeks
- Loss of interest in hobbies or activities you usually enjoy
- Withdrawal from friends and family
- Changes in sleep patterns (sleeping too much or too little)
- Significant weight or appetite changes
- Increased fatigue or loss of energy
- Difficulty concentrating or making decisions
- Talking about death or expressing hopelessness

If You Notice These Signs:
1. Don't dismiss them—these are real symptoms, not weakness
2. Talk to a doctor or mental health professional
3. Reach out to someone you trust
4. Avoid isolating yourself
5. Be patient with the recovery process

Supporting Someone with Depression:
- Listen without judgment
- Encourage professional help
- Be patient and supportive
- Don't minimize their feelings
- Help them stay connected to others
- Check in regularly
- Offer practical help when possible

Depression is treatable. Help is available.`},{id:6,category:"symptoms",title:"Signs of Anxiety to Watch For",description:"Recognizing anxiety in everyday life",content:`Common Anxiety Indicators:
- Persistent worry that's hard to control
- Physical symptoms: racing heart, sweating, trembling
- Restlessness or feeling on edge
- Difficulty concentrating
- Irritability
- Sleep problems
- Avoidance of situations that trigger anxiety
- Panic attacks or sudden intense fear

In Children & Teens:
- School refusal or avoidance
- Physical complaints (headaches, stomachaches)
- Excessive worry about grades or performance
- Withdrawal from activities
- Difficulty sleeping
- Acting out or irritability

When to Seek Help:
- Anxiety interferes with daily life
- Anxiety persists for several weeks
- You can't control worries
- Anxiety causes physical symptoms
- You're avoiding activities you enjoy

What to Do:
- Talk to a healthcare provider
- Seek therapy (CBT is highly effective for anxiety)
- Practice stress-reduction techniques
- Maintain healthy habits (exercise, sleep, nutrition)
- Connect with supportive people

Remember: Anxiety is treatable. Professional support can help you manage and overcome anxiety.`},{id:7,category:"prevention",title:"Suicide Prevention & Warning Signs",description:"Understanding suicide risk and how to help",content:`Suicide is preventable. If you or someone you know is struggling with suicidal thoughts, help is available.

Warning Signs Someone May Be Suicidal:
- Talking about wanting to die or having no purpose
- Researching ways to harm themselves
- Expressing feelings of hopelessness or being a burden
- Increasing substance use
- Giving away possessions
- Visiting or calling people to say goodbye
- Drastic mood changes
- Withdrawing from friends and activities
- Changes in eating or sleeping
- Expressing feelings of being trapped or in unbearable pain

If You're Having Suicidal Thoughts:
1. Reach out immediately to someone you trust—a friend, family member, therapist, or crisis service
2. Call the National Suicide Prevention Lifeline: 988 (available 24/7)
3. Text "HELLO" to 741741 (Crisis Text Line)
4. Call 911 or go to the nearest emergency room if you're in immediate danger
5. Remove access to means of self-harm if possible

If Someone You Know Is Suicidal:
- Take it seriously—don't dismiss their feelings
- Listen without judgment
- Ask directly: "Are you thinking about suicide?"
- Don't leave them alone
- Help them get professional help
- Call 988 or 911 for guidance
- Remove access to means of self-harm
- Stay in contact after they get help

Myth vs. Reality:
- MYTH: Asking about suicide will cause someone to be suicidal
- REALITY: Asking shows you care and opens the door to help

- MYTH: Suicidal people want to die
- REALITY: Most are ambivalent—they want relief from pain, not to end their lives

Remember: Recovery is possible. Many people who've experienced suicidal thoughts go on to live meaningful lives with proper support.`},{id:8,category:"struggling",title:"What to Do If You're Struggling",description:"Action steps when facing mental health challenges",content:`If you're struggling with your mental health, here are concrete steps you can take:

Immediate Steps:
1. Reach out to someone you trust
   - A friend, family member, or mentor
   - Don't isolate—connection is healing

2. Call a mental health helpline
   - National Suicide Prevention Lifeline: 988
   - Crisis Text Line: Text HELLO to 741741
   - These are free, confidential, and available 24/7

3. See a healthcare provider
   - Your primary care doctor can help
   - Ask for a referral to a therapist or psychiatrist
   - Be honest about your symptoms

4. Seek professional mental health care
   - Therapy (individual, family, or group)
   - Medication if recommended
   - Specialized programs for specific conditions

Self-Care Strategies:
- Sleep: Aim for 7-9 hours nightly
- Exercise: Even 20 minutes of movement helps
- Nutrition: Eat regular, balanced meals
- Limit substances: Reduce alcohol, drugs, caffeine
- Mindfulness: Try meditation, breathing exercises
- Connection: Spend time with supportive people
- Hobbies: Do activities you enjoy
- Nature: Spend time outdoors

If You're in Crisis:
- Call 911
- Go to the nearest emergency room
- Call 988
- Tell someone immediately
- Remove access to means of self-harm
- Don't be alone

Don't Wait:
- The sooner you get help, the sooner you can feel better
- It's not weakness to ask for help—it's strength
- Recovery is possible
- Many people have been where you are and recovered

You deserve support and care. Help is available.`},{id:9,category:"recovery",title:"The Recovery Journey",description:"What to expect as you heal and move forward",content:`Recovery from mental health challenges is possible. It's not always linear, but with support, you can heal.

What is Recovery?
Recovery doesn't mean your symptoms disappear—it means you learn to manage them and build a meaningful life despite challenges.

Stages of Recovery:
1. Crisis/Acute Phase
   - Get immediate support
   - Stabilize symptoms
   - Build safety

2. Early Recovery
   - Continue treatment
   - Learn coping skills
   - Build structure and routine
   - Develop awareness

3. Middle Recovery
   - Deeper healing work
   - Relationship repair
   - Skill building
   - Goal setting

4. Advanced Recovery
   - Increased independence
   - Purpose and meaning
   - Helping others
   - Sustained wellness

Supporting Your Recovery:
- Stay engaged in treatment
- Take medication as prescribed
- Practice coping skills daily
- Maintain healthy habits
- Build and strengthen relationships
- Engage in meaningful activities
- Be patient with yourself
- Celebrate progress

Setbacks Are Normal:
- Recovery isn't always linear
- Difficult periods happen
- They don't erase progress
- Reach out when struggling
- Adjust treatment as needed
- Keep moving forward

Sustainability:
- Continue therapy even when feeling better
- Maintain medication if prescribed
- Stay connected to support
- Practice self-care daily
- Keep hope alive

Recovery takes time, effort, and support—but it's absolutely possible.`},{id:10,category:"recovery",title:"Wellness Strategies & Self-Care",description:"Practical ways to maintain mental health",content:`Mental wellness is an ongoing practice. Here are evidence-based strategies:

Physical Wellness:
- Exercise: 150 minutes of activity weekly improves mood
- Sleep: Consistent sleep schedule is crucial
- Nutrition: Balanced diet supports brain health
- Medical care: Regular check-ups and medication compliance

Emotional Wellness:
- Mindfulness: Notice thoughts without judgment
- Emotions journal: Track and understand feelings
- Gratitude: Notice what's going well
- Creative expression: Art, music, writing, movement

Social Wellness:
- Connection: Spend time with supportive people
- Boundaries: Protect your energy
- Community: Find your tribe
- Vulnerability: Share authentically

Spiritual Wellness:
- Purpose: Engage in meaningful activities
- Values: Live aligned with what matters
- Practices: Meditation, prayer, nature, ritual
- Contribution: Help others, volunteer

Cognitive Wellness:
- Learning: Challenge your mind
- Problem-solving: Build skills
- Mindset: Cultivate positive thinking
- Breaks: Rest from stimulation

Daily Wellness Checklist:
- Moved my body
- Ate nourishing food
- Got quality sleep
- Connected with someone
- Practiced gratitude
- Took breaks
- Engaged in something meaningful
- Took medications/attended treatment

Small, consistent actions build lasting wellness.`}],le=e=>{const t=Ws.find(i=>i.q.startsWith(e));if(!t)throw new Error(`FAQ entry not found: ${e}`);return t.a},K=e=>Mi.find(t=>t.key===e),Fe=[{label:"Phone",value:be.phone},{label:"Email",value:be.email,href:`mailto:${be.email}`}],ye={label:"Contact us",to:"/contact-us"},ge={label:"Book an appointment",to:"/book-appointment"},vt=["What services do you offer?","How do I book an appointment?","Where are you located?","How can I contact you?","Do you accept insurance?","Tell me about Dove Health"],Mr={text:["Hi there! I'm the Dove Health virtual assistant.","I can help with our services, appointments, location and contact details. What would you like to know?"],note:"Automated assistant — I can't provide medical advice."},Dr={text:["Sorry, I couldn't find an answer to that on our website. Our care team will be glad to help:"],facts:Fe,links:[ye]},Er=["What services do you offer?","How do I book an appointment?","How can I contact you?"],Rr=[{id:"crisis",override:!0,keywords:{suicide:3,suicidal:3,crisis:3,emergency:3,overdose:3,selfharm:3,988:3,911:3},phrases:{"kill myself":3,"end my life":3,"hurt myself":3,"harm myself":3,"self harm":3,"want to die":3,"in danger":3,"not safe":3},answer:{tone:"alert",text:[gn,Cr]},suggestions:["How can I contact you?"]},{id:"medical-advice",keywords:{diagnose:3,diagnosis:3,dosage:3,dose:2,prescribe:3,prescription:3},phrases:{"should i take":3,"what medication":3,"which medication":3,"what medicine":3,"do i have":3,"am i depressed":3,"is it normal":2,"how do i treat":3,"how to treat":3,"how to cure":3,"medical advice":3,"what should i do":2,"is something wrong with me":3},answer:{text:["I'm an automated assistant, so I can't give medical advice, diagnoses or treatment recommendations.",le("What should I expect at my first visit?"),gn],links:[ge,ye]},suggestions:["How do I book an appointment?","What services do you offer?"]},{id:"contact",keywords:{contact:2,phone:3,number:2,call:2,telephone:3,email:3,mail:2,fax:3,reach:2,talk:1,speak:1,human:2,person:1,team:1,staff:1},phrases:{"get in touch":3,"contact number":3,"phone number":3,"email address":3,"reach your team":3,"talk to someone":3,"speak to someone":3,"real person":3},answer:{text:["You can reach the Dove Health care team here:"],facts:[...Fe,{label:"Fax",value:be.fax}],links:[ye],footnote:"You can also send us a message through the Contact Us form."},suggestions:["Where are you located?","How do I book an appointment?"]},{id:"location",keywords:{address:3,location:3,located:3,where:1,office:2,direction:3,map:2,visit:1,baltimore:2,maryland:1,clinic:1,find:1},phrases:{"where are you":3,"find your office":3,"how do i get there":3,"how to get there":3,"your office":2},answer:{text:["Dove Health is located at:"],facts:[{label:"Address",value:be.address}],links:[{label:"Open in Google Maps",href:be.mapUrl,external:!0},ye]},suggestions:["How can I contact you?","How do I book an appointment?"]},{id:"appointment",keywords:{appointment:3,book:3,booking:3,schedule:3,scheduling:3,consultation:2,session:1,intake:2,register:2,enroll:2,form:1,request:1},phrases:{"get started":3,"getting started":3,"first appointment":3,"make an appointment":3,"see someone":2,"sign up":2,"become a client":3},answer:{text:[le("How do I schedule my first appointment?")],facts:[{label:"Phone",value:be.phone}],links:[ge,{label:"Contact Us form",to:"/contact-us"}]},suggestions:["What should I expect at my first visit?","Do you accept insurance?"]},{id:"first-visit",keywords:{expect:3,assessment:2},phrases:{"first visit":3,"first session":3,"what happens":2},answer:{text:[le("What should I expect at my first visit?")],links:[ge]},suggestions:["How do I book an appointment?","Do you accept insurance?"]},{id:"insurance",keywords:{insurance:3,insured:3,coverage:3,cover:2,covered:2,medicaid:3,medicare:3,cost:2,price:2,fee:2,pay:2,payment:2,afford:2},phrases:{"how much":3},answer:{text:[le("Do you accept insurance?")],facts:Fe,links:[ye]},suggestions:["How do I book an appointment?","What services do you offer?"]},{id:"hours",keywords:{hour:3,open:2,opening:3,closing:3,close:1,timing:3,weekend:3,saturday:3,sunday:3},phrases:{"what time":3,"business hours":3,"office hours":3,"when are you":3},answer:{text:["Our website doesn't list office hours, so I can't confirm them here. Please contact our care team and they'll be glad to help:"],facts:Fe,links:[ye]},suggestions:["Where are you located?","How do I book an appointment?"]},{id:"services",keywords:{service:3,offer:2,provide:2,program:2,treatment:2,therapy:1,help:1,care:1,support:1},phrases:{"what do you offer":3,"what can you help":3,"kind of help":2,"types of":1},answer:{text:[le("What services does Dove Health provide?")],list:Mi.map(({title:e,link:t})=>({title:e,to:t}))},suggestions:["Tell me about PRP","How do I book an appointment?"]},{id:"service-omhc",keywords:{omhc:4,outpatient:3,psychiatric:2,psychiatrist:2,medication:3,clinic:1},phrases:{"outpatient mental health":4,"mental health clinic":3},answer:{title:K("omhc").title,text:[K("omhc").desc],links:[{label:"Learn more about OMHC",to:K("omhc").link},ge]},suggestions:["What other services do you offer?","How do I book an appointment?"]},{id:"service-prp",keywords:{prp:4,rehabilitation:4,rehab:3,independence:2,independent:2,job:1,career:1},phrases:{"psychiatric rehabilitation":4,"life skills":3},answer:{title:K("prp").title,text:[K("prp").desc,le("What is PRP and who is it for?")],links:[{label:"Learn more about PRP",to:K("prp").link},ge]},suggestions:["What other services do you offer?","How do I book an appointment?"]},{id:"service-family",keywords:{family:4,families:4,parent:2,caregiver:2,relative:2,marriage:2,couple:2},phrases:{"family counseling":5,"loved one":2,"family members":3},answer:{title:K("family").title,text:[K("family").desc,le("Can family members be involved in treatment?")],links:[{label:"Learn more about family counseling",to:K("family").link},ge]},suggestions:["What other services do you offer?","How do I book an appointment?"]},{id:"service-personal",keywords:{personal:3,individual:3,counseling:2,counselor:2,therapist:2,trauma:2,resilience:2},phrases:{"personal counseling":5,"one on one":3,"individual therapy":4,"talk therapy":3},answer:{title:K("personal").title,text:[K("personal").desc],links:[{label:"Learn more about personal counseling",to:K("personal").link},ge]},suggestions:["What other services do you offer?","How do I book an appointment?"]},{id:"service-dui",keywords:{dui:4,dwi:4},phrases:{"dui education":5,"drunk driving":3},answer:{text:["DUI education is one of the services Dove Health offers, alongside OMHC, PRP and counseling. For details, please contact our care team:"],facts:Fe,links:[ye]},suggestions:["What services do you offer?","How do I book an appointment?"]},{id:"about",keywords:{about:1,company:3,organization:3,mission:3,history:2,dove:1},phrases:{"who are you":4,"who is dove":4,"tell me about":1,"what is dove health":4,"what does dove health do":5,"what do you do":4,"about dove health":3,"about you":3,"about your company":4},answer:{text:[Tr,Pr,`Our mission: ${Nr}`],links:[{label:"About Dove Health",to:"/about-us"}]},suggestions:["What services do you offer?","Are your clinicians licensed?"]},{id:"accreditation",keywords:{licensed:3,license:3,accredited:3,accreditation:3,certified:3,qualified:2,approved:2,credential:2},phrases:{"joint commission":4},answer:{text:[le("Are your clinicians licensed and accredited?")],links:[{label:"About Dove Health",to:"/about-us"}]},suggestions:["Tell me about Dove Health","What services do you offer?"]},{id:"resources",keywords:{resource:3,article:2,learn:2,education:1,depression:2,anxiety:2,ptsd:2,bipolar:2,symptom:2,sign:1,condition:2,wellness:1},phrases:{"warning signs":3,"mental health information":3},answer:{text:["Our Educational Resources page covers:"],list:ti.map(e=>({title:e.name})),links:[{label:"Open Educational Resources",to:"/resources"}],footnote:"These resources are educational. For personalized treatment and support, our experienced team is here to help."},suggestions:["How do I book an appointment?","What services do you offer?"]},{id:"greeting",keywords:{hi:2,hello:2,hey:2,hiya:2,greetings:2},phrases:{"good morning":2,"good afternoon":2,"good evening":2},answer:{text:["Hello! How can I help you today?"]},suggestions:vt.slice(0,4)},{id:"thanks",keywords:{thanks:2,thank:2,thx:2,appreciate:2},answer:{text:["You're welcome! Is there anything else I can help you with?"]},suggestions:vt.slice(0,3)},{id:"goodbye",keywords:{bye:2,goodbye:2},phrases:{"see you":2,"that's all":2,"thats all":2},answer:{text:["Take care! If you have more questions later, I'm right here."]},suggestions:[]}],vn={adress:"address",addres:"address",adres:"address",adddress:"address",locaton:"location",loaction:"location",locatoin:"location",lokation:"location",appoinment:"appointment",apointment:"appointment",appointmnet:"appointment",appointement:"appointment",appt:"appointment",appts:"appointment",servise:"service",servises:"services",sevices:"services",serivces:"services",servics:"services",emial:"email",emal:"email",gmail:"email",contct:"contact",conatct:"contact",contac:"contact",phn:"phone",phne:"phone",fone:"phone",mobile:"phone",cell:"phone",numbr:"number",nubmer:"number",shedule:"schedule",schedual:"schedule",scedule:"schedule",insurence:"insurance",insurace:"insurance",insuranse:"insurance",counselling:"counseling",councelling:"counseling",counciling:"counseling",councilling:"counseling",conselling:"counseling",counsling:"counseling",counselor:"counselor",counsellor:"counselor",therapy:"therapy",theraphy:"therapy",therepy:"therapy",rehabilitaion:"rehabilitation",rehabilation:"rehabilitation",psychatric:"psychiatric",psychiatic:"psychiatric",phsychiatric:"psychiatric",timings:"timing",hrs:"hour",thnx:"thanks",thanx:"thanks",ty:"thanks",helo:"hello",hii:"hi",hai:"hi",u:"you",ur:"your",r:"are",pls:"please",plz:"please"},Vr=new Set("a an the and or but if of to in on at by for from with about into over under is are was were be been being am do does did have has had can could will would shall should may might must i me my mine you your yours we us our ours they them their he she it its this that these those there here what where when which who whom whose why how please hey yes yeah okay ok sure just also very really want need know like tell give show get got make let say see look find some any all more most other much many few lot lots thing things something anything nothing way ways time day today now still write right while white where there three their whats wheres hows".split(" "));function ii(e){return String(e||"").toLowerCase().replace(/e-mail/g,"email").replace(/[’‘`]/g,"'").replace(/&/g," and ").replace(/(\d)[\s().-]+(?=\d)/g,"$1").replace(/'/g,"").replace(/[^a-z0-9\s]/g," ").replace(/\s+/g," ").trim()}function qs(e){return e.length>4&&e.endsWith("ies")?e.slice(0,-3)+"y":e.length>3&&e.endsWith("s")&&!e.endsWith("ss")?e.slice(0,-1):e}function Ir(e,t,i){if(Math.abs(e.length-t.length)>i)return i+1;const s=Array.from({length:e.length+1},(a,r)=>[r]);for(let a=1;a<=t.length;a++)s[0][a]=a;for(let a=1;a<=e.length;a++){let r=1/0;for(let o=1;o<=t.length;o++){const l=e[a-1]===t[o-1]?0:1;s[a][o]=Math.min(s[a-1][o]+1,s[a][o-1]+1,s[a-1][o-1]+l),a>1&&o>1&&e[a-1]===t[o-2]&&e[a-2]===t[o-1]&&(s[a][o]=Math.min(s[a][o],s[a-2][o-2]+1)),r=Math.min(r,s[a][o])}if(r>i)return i+1}return s[e.length][t.length]}const Di=Rr.map(e=>({...e,kw:Object.entries(e.keywords||{}).map(([t,i])=>[ii(t),i]),ph:Object.entries(e.phrases||{}).map(([t,i])=>[ii(t),i])})),Lr=[...new Set(Di.flatMap(e=>e.kw.map(([t])=>t)).filter(e=>/^[a-z]{5,}$/.test(e)))];function Br(e){if(vn[e])return vn[e];if(e.length<5||Vr.has(e)||/\d/.test(e)||Di.some(r=>r.kw.some(([o])=>o===e||o===qs(e))))return e;const i=e.length>=8?2:1;let s=e,a=i+1;for(const r of Lr){const o=Ir(e,r,i);o<a&&(a=o,s=r)}return a<=i?s:e}function Or(e){const t=ii(e),i=t?t.split(" ").map(Br):[],s=` ${i.join(" ")} `,a=new Set(i.flatMap(r=>[r,qs(r)]));return Di.map(r=>{let o=0;for(const[l,c]of r.kw)a.has(l)&&(o+=c);for(const[l,c]of r.ph)l&&s.includes(` ${l} `)&&(o+=c);return{intent:r,score:o}})}function zr(e){const t=Or(e),i=t.find(a=>a.intent.override&&a.score>0);if(i)return yn(i.intent);let s=null;for(const a of t)a.score>0&&(!s||a.score>s.score)&&(s=a);return s?yn(s.intent):{id:"fallback",answer:Dr,suggestions:Er}}function yn(e){return{id:e.id,answer:e.answer,suggestions:e.suggestions||[]}}const Fr=`
  .dh-chat__launcher {
    position: fixed;
    right: 20px;
    bottom: 20px;
    z-index: 10000;
    width: 60px;
    height: 60px;
    display: grid;
    place-items: center;
    border: 0;
    border-radius: 50%;
    background: var(--dh-brand);
    color: #fff;
    cursor: pointer;
    box-shadow: 0 16px 34px -14px rgba(11, 64, 119, 0.75), 0 0 0 4px rgba(255, 255, 255, 0.9);
    transition: transform 0.25s var(--dh-ease), background-color 0.25s;
  }

  .dh-chat__launcher:hover { background: var(--dh-brand-700); transform: translateY(-2px); }
  .dh-chat__launcher svg { transition: transform 0.3s var(--dh-ease); }
  .dh-chat__launcher[aria-expanded="true"] svg { transform: rotate(90deg); }

  .dh-chat__panel {
    position: fixed;
    right: 20px;
    bottom: 92px;
    z-index: 10001;
    width: min(392px, calc(100vw - 40px));
    height: min(640px, calc(100vh - 116px));
    height: min(640px, calc(100dvh - 116px));
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border: 1px solid var(--dh-line);
    border-radius: 12px;
    background: #fff;
    box-shadow: 0 30px 70px -30px rgba(14, 42, 71, 0.45), 0 8px 20px -12px rgba(14, 42, 71, 0.2);
    transform-origin: 100% 100%;
    opacity: 0;
    visibility: hidden;
    transform: translateY(12px) scale(0.97);
    transition: opacity 0.22s var(--dh-ease), transform 0.22s var(--dh-ease), visibility 0s linear 0.22s;
  }

  .dh-chat__panel.is-open {
    opacity: 1;
    visibility: visible;
    transform: none;
    transition: opacity 0.26s var(--dh-ease), transform 0.26s var(--dh-ease), visibility 0s;
  }

  .dh-chat__head {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 16px 14px 16px 18px;
    background: var(--dh-brand);
    color: #fff;
  }

  .dh-chat__avatar {
    width: 40px;
    height: 40px;
    flex-shrink: 0;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: #fff;
  }

  .dh-chat__avatar .dh-dove-mark { width: 17px; background-color: var(--dh-brand); }

  .dh-chat__titles { flex: 1; min-width: 0; }

  .dh-chat__titles h2 {
    margin: 0;
    font-size: 15.5px;
    font-weight: 700;
    letter-spacing: -0.01em;
    line-height: 1.3;
  }

  .dh-chat__titles p {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 2px 0 0;
    font-size: 12.5px;
    color: rgba(255, 255, 255, 0.78);
  }

  .dh-chat__titles .dot { width: 7px; height: 7px; border-radius: 50%; background: #5fd59a; }

  .dh-chat__icon-btn {
    width: 36px;
    height: 36px;
    flex-shrink: 0;
    display: grid;
    place-items: center;
    border: 0;
    border-radius: 10px;
    background: transparent;
    color: #fff;
    cursor: pointer;
    transition: background-color 0.2s;
  }

  .dh-chat__icon-btn:hover { background: rgba(255, 255, 255, 0.14); }
  .dh-chat__icon-btn:focus-visible { outline: 2px solid #fff; outline-offset: 1px; }

  .dh-chat__body {
    flex: 1;
    overflow-y: auto;
    overscroll-behavior: contain;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 18px 16px 12px;
    background: var(--dh-sand-50);
  }

  .dh-msg {
    max-width: 88%;
    padding: 11px 14px;
    border-radius: 10px;
    font-size: 14.5px;
    line-height: 1.55;
    overflow-wrap: anywhere;
    animation: dh-msg-in 0.25s var(--dh-ease);
  }

  @keyframes dh-msg-in {
    from { opacity: 0; transform: translateY(6px); }
    to { opacity: 1; transform: none; }
  }

  .dh-msg p { margin: 0; }
  .dh-msg p + p { margin-top: 8px; }

  .dh-msg--bot {
    align-self: flex-start;
    border: 1px solid var(--dh-line);
    border-top-left-radius: 3px;
    background: #fff;
    color: var(--dh-ink);
  }

  .dh-msg--user {
    align-self: flex-end;
    border-top-right-radius: 3px;
    background: var(--dh-brand);
    color: #fff;
  }

  .dh-msg--alert {
    border-color: rgba(180, 35, 24, 0.22);
    border-left: 3px solid var(--dh-crisis);
    background: var(--dh-crisis-50);
  }

  .dh-msg__title { font-weight: 700; color: var(--dh-brand); }

  .dh-msg__list { margin: 8px 0 0; padding: 0; list-style: none; display: grid; gap: 6px; }

  .dh-msg__list li {
    position: relative;
    padding-left: 14px;
  }

  .dh-msg__list li::before {
    content: "";
    position: absolute;
    left: 0;
    top: 0.62em;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--dh-accent);
  }

  .dh-msg a { color: var(--dh-brand); font-weight: 600; text-decoration: underline; text-underline-offset: 2px; }

  .dh-msg__facts { display: grid; gap: 6px; margin: 10px 0 0; }
  .dh-msg__facts div { display: grid; grid-template-columns: 64px minmax(0, 1fr); gap: 8px; }
  .dh-msg__facts dt { font-size: 12px; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; color: var(--dh-muted); padding-top: 2px; }
  .dh-msg__facts dd { margin: 0; font-weight: 600; }

  .dh-msg__foot { color: var(--dh-ink-2); font-size: 13.5px; }

  .dh-msg__links { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }

  .dh-msg .dh-msg__link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 34px;
    padding: 0 12px;
    border-radius: var(--dh-radius);
    background: var(--dh-sky-50);
    font-size: 13px;
    font-weight: 600;
    color: var(--dh-brand);
    text-decoration: none;
    transition: background-color 0.2s, color 0.2s;
  }

  .dh-msg .dh-msg__link:hover { background: var(--dh-brand); color: #fff; }

  .dh-msg__note { margin-top: 10px !important; font-size: 12.5px; color: var(--dh-muted); }

  .dh-typing { display: inline-flex; gap: 4px; padding: 14px 16px; }

  .dh-typing span {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--dh-sky-200);
    animation: dh-dot 1.1s infinite ease-in-out;
  }

  .dh-typing span:nth-child(2) { animation-delay: 0.15s; }
  .dh-typing span:nth-child(3) { animation-delay: 0.3s; }

  @keyframes dh-dot {
    0%, 60%, 100% { transform: translateY(0); background: var(--dh-sky-200); }
    30% { transform: translateY(-4px); background: var(--dh-dove); }
  }

  .dh-chat__chips { display: flex; flex-wrap: wrap; gap: 6px; padding-top: 4px; }

  .dh-chat__chip {
    padding: 8px 12px;
    border: 1px solid rgba(11, 64, 119, 0.25);
    border-radius: var(--dh-radius);
    background: #fff;
    font-family: inherit;
    font-size: 13px;
    font-weight: 500;
    color: var(--dh-brand);
    text-align: left;
    cursor: pointer;
    transition: background-color 0.2s, border-color 0.2s, color 0.2s;
  }

  .dh-chat__chip:hover { background: var(--dh-brand); border-color: var(--dh-brand); color: #fff; }

  .dh-chat__composer {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 12px 8px;
    border-top: 1px solid var(--dh-line);
    background: #fff;
  }

  .dh-chat__composer input {
    flex: 1;
    min-width: 0;
    height: 46px;
    padding: 0 14px;
    border: 1px solid var(--dh-line-strong);
    border-radius: var(--dh-radius);
    background: #fff;
    font-family: inherit;
    font-size: 15px;
    color: var(--dh-ink);
    transition: border-color 0.2s, box-shadow 0.2s;
  }

  .dh-chat__composer input::placeholder { color: #8797a8; }

  .dh-chat__composer input:focus {
    outline: none;
    border-color: var(--dh-brand);
    box-shadow: 0 0 0 4px rgba(11, 64, 119, 0.12);
  }

  .dh-chat__send {
    width: 46px;
    height: 46px;
    flex-shrink: 0;
    display: grid;
    place-items: center;
    border: 0;
    border-radius: var(--dh-radius);
    background: var(--dh-brand);
    color: #fff;
    cursor: pointer;
    transition: background-color 0.2s, opacity 0.2s;
  }

  .dh-chat__send:hover { background: var(--dh-brand-700); }
  .dh-chat__send:disabled { opacity: 0.4; cursor: not-allowed; }

  .dh-chat__privacy {
    margin: 0;
    padding: 0 16px 12px;
    background: #fff;
    font-size: 11.5px;
    color: var(--dh-muted);
    text-align: center;
  }

  @media (max-width: 520px) {
    .dh-chat__panel {
      inset: 0;
      width: 100%;
      height: 100%;
      border: 0;
      border-radius: 0;
      transform: translateY(24px);
    }

    .dh-chat__launcher { right: 16px; bottom: 16px; }
    .dh-chat__launcher.is-hidden { opacity: 0; pointer-events: none; }
    .dh-msg { max-width: 92%; }
  }
`,xn=()=>typeof window<"u"&&window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;function Hr(){const e=f.useRef(1),t=()=>({id:0,from:"bot",answer:Mr}),[i,s]=f.useState(!1),[a,r]=f.useState(()=>[t()]),[o,l]=f.useState(vt),[c,d]=f.useState(""),[h,u]=f.useState(!1),p=f.useRef(null),m=f.useRef(null),g=f.useRef(null),x=f.useRef(null),y=f.useCallback(()=>{s(!1),g.current?.focus()},[]);f.useEffect(()=>{if(!i)return;const j=setTimeout(()=>m.current?.focus(),120),k=T=>{T.key==="Escape"&&y()};return document.addEventListener("keydown",k),()=>{clearTimeout(j),document.removeEventListener("keydown",k)}},[i,y]),f.useEffect(()=>{const j=p.current;j&&j.scrollTo({top:j.scrollHeight,behavior:xn()?"auto":"smooth"})},[a,h,i]),f.useEffect(()=>()=>clearTimeout(x.current),[]);const v=j=>{const k=String(j||"").trim().slice(0,300);if(!k||h)return;r(N=>[...N,{id:e.current++,from:"user",text:k}]),d(""),l([]),u(!0);const T=zr(k);x.current=setTimeout(()=>{r(N=>[...N,{id:e.current++,from:"bot",answer:T.answer}]),l(T.suggestions),u(!1)},xn()?0:520)},w=()=>{clearTimeout(x.current),r([t()]),l(vt),u(!1),d(""),m.current?.focus()},b=()=>{window.matchMedia?.("(max-width: 520px)").matches&&s(!1)};return n.jsxs("div",{className:"dh-chat",children:[n.jsx("style",{children:Fr}),n.jsxs("section",{id:"dh-chat-panel",className:`dh-chat__panel${i?" is-open":""}`,role:"dialog","aria-modal":"false","aria-labelledby":"dh-chat-title","aria-hidden":!i,children:[n.jsxs("header",{className:"dh-chat__head",children:[n.jsx("span",{className:"dh-chat__avatar","aria-hidden":"true",children:n.jsx("span",{className:"dh-dove-mark"})}),n.jsxs("div",{className:"dh-chat__titles",children:[n.jsx("h2",{id:"dh-chat-title",children:"Dove Health Assistant"}),n.jsxs("p",{children:[n.jsx("span",{className:"dot","aria-hidden":"true"}),"Answers from our website"]})]}),n.jsx("button",{type:"button",className:"dh-chat__icon-btn",onClick:w,"aria-label":"Restart conversation",title:"Restart conversation",children:n.jsx(Jo,{size:18})}),n.jsx("button",{type:"button",className:"dh-chat__icon-btn",onClick:y,"aria-label":"Close chat",title:"Close chat",children:n.jsx(Qt,{size:20})})]}),n.jsxs("div",{className:"dh-chat__body",ref:p,role:"log","aria-live":"polite","aria-relevant":"additions",children:[a.map(j=>j.from==="user"?n.jsx("div",{className:"dh-msg dh-msg--user",children:n.jsx("p",{children:j.text})},j.id):n.jsx(Wr,{answer:j.answer,onNavigate:b},j.id)),h&&n.jsxs("div",{className:"dh-msg dh-msg--bot dh-typing",role:"status","aria-label":"Assistant is typing",children:[n.jsx("span",{}),n.jsx("span",{}),n.jsx("span",{})]}),!h&&o.length>0&&n.jsx("div",{className:"dh-chat__chips","aria-label":"Suggested questions",children:o.map(j=>n.jsx("button",{type:"button",className:"dh-chat__chip",onClick:()=>v(j),children:j},j))})]}),n.jsxs("form",{className:"dh-chat__composer",onSubmit:j=>{j.preventDefault(),v(c)},children:[n.jsx("label",{htmlFor:"dh-chat-input",className:"dh-visually-hidden",children:"Type your question"}),n.jsx("input",{id:"dh-chat-input",ref:m,value:c,onChange:j=>d(j.target.value),placeholder:"Type your question…",maxLength:300,autoComplete:"off"}),n.jsx("button",{type:"submit",className:"dh-chat__send",disabled:!c.trim()||h,"aria-label":"Send message",children:n.jsx(Ci,{size:18})})]}),n.jsx("p",{className:"dh-chat__privacy",children:"Please don't share personal or medical details here."})]}),n.jsx("button",{ref:g,type:"button",className:`dh-chat__launcher${i?" is-hidden":""}`,onClick:()=>i?y():s(!0),"aria-label":i?"Close chat assistant":"Open chat assistant","aria-expanded":i,"aria-controls":"dh-chat-panel",children:i?n.jsx(Qt,{size:24}):n.jsx(Qo,{size:26})})]})}function Wr({answer:e,onNavigate:t}){return n.jsxs("div",{className:`dh-msg dh-msg--bot${e.tone==="alert"?" dh-msg--alert":""}`,children:[e.title&&n.jsx("p",{className:"dh-msg__title",children:e.title}),e.text?.map((i,s)=>n.jsx("p",{children:i},s)),e.list&&n.jsx("ul",{className:"dh-msg__list",children:e.list.map(i=>n.jsx("li",{children:i.to?n.jsx(z,{to:i.to,onClick:t,children:i.title}):i.title},i.title))}),e.facts&&n.jsx("dl",{className:"dh-msg__facts",children:e.facts.map(i=>n.jsxs("div",{children:[n.jsx("dt",{children:i.label}),n.jsx("dd",{children:i.href?n.jsx("a",{href:i.href,children:i.value}):i.value})]},i.label))}),e.footnote&&n.jsx("p",{className:"dh-msg__foot",children:e.footnote}),e.links&&n.jsx("div",{className:"dh-msg__links",children:e.links.map(i=>i.external?n.jsxs("a",{href:i.href,target:"_blank",rel:"noopener noreferrer",className:"dh-msg__link",children:[i.label,n.jsx(er,{size:13,"aria-hidden":"true"})]},i.label):n.jsxs(z,{to:i.to,onClick:t,className:"dh-msg__link",children:[i.label,n.jsx(Y,{size:13})]},i.label))}),e.note&&n.jsx("p",{className:"dh-msg__note",children:e.note})]})}const bn="/assets/hero-session-wide-AETZ6tK3.webp",qr="/assets/hero-session-wide-760-DscHhVVU.webp",Us=5e3,Ur=`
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
  .home-hero__dot.is-active > span { width: 100%; animation: home-hero-fill ${Us}ms linear both; }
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
`;function $r(){const e=[{label:"Mental Health & Recovery Services",title:`Mental wellness,
life success`,desc:"Dove Health provides compassionate, evidence-based mental health and substance use treatment, with personalized care designed to support recovery, wellness, and long-term success."},{label:"Outpatient Mental Health Services",title:`Empowering minds,
transforming lives`,desc:"Access professional outpatient mental health services, including OMHC, PRP programs, counseling, and personalized behavioral health support tailored to your individual needs."}],[t,i]=f.useState(0),[s,a]=f.useState(!1);return f.useEffect(()=>{const r=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;if(s||r)return;const o=setInterval(()=>{i(l=>(l+1)%e.length)},Us);return()=>clearInterval(o)},[s,e.length,t]),n.jsxs("section",{className:`home-hero${s?" is-paused":""}`,onMouseEnter:()=>a(!0),onMouseLeave:()=>a(!1),onFocus:()=>a(!0),onBlur:()=>a(!1),children:[n.jsx("style",{children:Ur}),n.jsxs("div",{className:"home-hero__grid",children:[n.jsxs("div",{className:"home-hero__copy",children:[n.jsx("div",{className:"home-hero__stack",children:e.map((r,o)=>n.jsx("p",{className:`dh-kicker${o===t?" is-active home-hero__animate":""}`,"aria-hidden":o!==t,children:r.label},`label-${o}-${t}`))}),n.jsx("h1",{className:"dh-display home-hero__title home-hero__stack",children:e.map((r,o)=>{const[l,c]=r.title.split(`
`);return n.jsxs("span",{className:o===t?"is-active home-hero__animate d1":void 0,"aria-hidden":o!==t,children:[l,`
`,n.jsx("em",{children:c})]},`title-${o}-${t}`)})}),n.jsx("div",{className:"home-hero__desc home-hero__stack",children:e.map((r,o)=>n.jsx("p",{className:`dh-lead${o===t?" is-active home-hero__animate d2":""}`,"aria-hidden":o!==t,children:r.desc},`desc-${o}-${t}`))}),n.jsxs("div",{className:"home-hero__ctas",children:[n.jsxs("a",{href:"/book-appointment",className:"dh-btn dh-btn--primary",children:["Book appointment",n.jsx(Y,{})]}),n.jsxs("a",{href:"tel:+14109882335",className:"dh-btn dh-btn--secondary",children:[n.jsx(ke,{size:17,"aria-hidden":"true"}),"Call us now"]})]}),n.jsx("div",{className:"home-hero__dots",children:e.map((r,o)=>n.jsx("button",{onClick:()=>i(o),className:`home-hero__dot${o===t?" is-active":""}`,"aria-label":`Show slide ${o+1}`,"aria-current":o===t?"true":void 0,children:n.jsx("span",{"aria-hidden":"true"})},`${o}-${t}`))})]}),n.jsxs("figure",{className:"home-hero__media",children:[n.jsx("div",{className:"home-hero__depth dh-parallax","aria-hidden":"true",children:n.jsx("img",{src:bn,srcSet:`${qr} 760w, ${bn} 1400w`,sizes:"(min-width: 1024px) 50vw, 100vw",alt:"",width:1400,height:1375,fetchPriority:"high",decoding:"async"})}),n.jsxs("figcaption",{className:"home-hero__note",children:[n.jsx("span",{className:"home-hero__note-icon","aria-hidden":"true",children:n.jsx(At,{size:20})}),n.jsxs("span",{children:[n.jsx("strong",{children:"Joint Commission accredited"}),n.jsx("span",{children:"Licensed Maryland behavioral health provider"})]})]})]})]})]})}const Yr="/assets/about-pAkI-rJ6.jpg",Gr=`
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
`;function Kr(){const e=[{label:"OMHC"},{label:"PRP"},{label:"DUI Education"}];return n.jsxs("section",{className:"dh-section",children:[n.jsx("style",{children:Gr}),n.jsxs("div",{className:"dh-container dh-grid home-about__grid",children:[n.jsxs("div",{className:"dh-col-6","data-reveal":!0,children:[n.jsx("span",{className:"dh-kicker",children:"About Dove Health"}),n.jsxs("h2",{className:"dh-h2",children:["Dedicated to mental wellness, ",n.jsx("em",{children:"recovery"})," & lifelong support"]}),n.jsx("p",{className:"dh-lead home-about__body",children:"Dove Health is a certified outpatient mental health clinic in Maryland providing comprehensive OMHC services, Psychiatric Rehabilitation Programs, DUI education, and behavioral health support. Our evidence-based approach focuses on personalized care, long-term recovery, and empowering individuals to live stable and meaningful lives."}),n.jsx("ul",{className:"home-about__credentials",children:e.map(t=>n.jsxs("li",{children:[n.jsx(tr,{size:16,strokeWidth:2.4,"aria-hidden":"true"}),t.label]},t.label))}),n.jsxs("div",{className:"home-about__foot",children:[n.jsxs("a",{href:"/about-us",className:"dh-link",children:["Learn More",n.jsx(Y,{})]}),n.jsxs("span",{className:"home-about__trust",children:[n.jsx(At,{size:18,"aria-hidden":"true"}),"Licensed Maryland behavioral health provider"]})]})]}),n.jsx("div",{className:"dh-col-5 dh-col-start-8 home-about__visual",children:n.jsxs("figure",{className:"dh-figure home-about__figure",children:[n.jsx("div",{className:"dh-frame","data-reveal":"image",style:{"--dh-reveal-delay":"120ms"},children:n.jsx("img",{src:Yr,alt:"Professional mental health consultation at Dove Health",width:551,height:680,loading:"lazy",decoding:"async"})}),n.jsx("figcaption",{children:"Person-centered care"})]})})]})]})}const $s="/assets/omhc-Dmtn5RhK.jpg",Ys="/assets/prp-D8q0ESgp.jpg",Gs="/assets/family-BTHRUbUC.jpg",Ks="/assets/therapy4-BrklQhyF.jpg",at=e=>{const{title:t,desc:i,link:s}=Mi.find(a=>a.key===e);return{title:t,desc:i,link:s}},Xr=`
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
`;function Zr(){const e=[{...at("omhc"),img:$s},{...at("prp"),img:Ys},{...at("family"),img:Gs},{...at("personal"),img:Ks}],[t,i]=f.useState(0);return n.jsxs("section",{className:"dh-section home-services",children:[n.jsx("style",{children:Xr}),n.jsxs("div",{className:"dh-container",children:[n.jsxs("div",{className:"dh-grid home-services__head","data-reveal":!0,children:[n.jsxs("div",{className:"dh-col-7",children:[n.jsx("span",{className:"dh-kicker",children:"Our Services"}),n.jsx("h2",{className:"dh-h2",children:"Specialist Mental Health Consultation Services"})]}),n.jsx("p",{className:"dh-lead dh-col-5",children:"Comprehensive behavioral healthcare designed to promote recovery, emotional resilience, and long-term personal growth."})]}),n.jsxs("div",{className:"dh-grid home-services__layout",children:[n.jsxs("div",{className:"dh-col-5 home-services__stage","aria-hidden":"true",children:[n.jsx("div",{className:"home-services__frame","data-reveal":"image",children:e.map((s,a)=>n.jsx("img",{src:s.img,alt:"",loading:"lazy",decoding:"async",className:a===t?"is-active":void 0},s.title))}),n.jsxs("p",{className:"home-services__caption",children:[n.jsx("b",{children:String(t+1).padStart(2,"0")}),e[t].title]})]}),n.jsx("ul",{className:"dh-col-6 dh-col-start-7 home-services__list",children:e.map((s,a)=>n.jsx("li",{"data-reveal":!0,style:{"--dh-reveal-delay":`${a*70}ms`},children:n.jsxs(z,{to:s.link,className:`home-service${a===t?" is-active":""}`,onMouseEnter:()=>i(a),onFocus:()=>i(a),children:[n.jsx("span",{className:"home-service__thumb",children:n.jsx("img",{src:s.img,alt:s.title,loading:"lazy",decoding:"async"})}),n.jsx("span",{className:"home-service__num","aria-hidden":"true",children:String(a+1).padStart(2,"0")}),n.jsx("h3",{className:"home-service__title",children:s.title}),n.jsx("p",{className:"home-service__desc",children:s.desc}),n.jsxs("span",{className:"home-service__more",children:["Read More",n.jsx(Y,{})]})]})},s.title))})]})]})]})}const Jr="/assets/whyus-X6Moppp5.jpg",Qr=`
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
`;function el(){const e=["Personalized, client-centered recovery planning","Licensed and highly experienced mental health specialists","Evidence-based therapeutic approaches","Safe, confidential and supportive care environment"];return n.jsxs("section",{className:"home-why dh-on-dark",children:[n.jsx("style",{children:Qr}),n.jsxs("div",{className:"home-why__band",children:[n.jsxs("figure",{className:"home-why__photo",style:{margin:0},children:[n.jsx("div",{className:"dh-parallax",style:{position:"absolute",inset:0},children:n.jsx("img",{src:Jr,alt:"Mental health therapy consultation",width:1500,height:1e3,loading:"lazy",decoding:"async"})}),n.jsx("figcaption",{className:"home-why__caption",children:"Confidential & licensed care"})]}),n.jsx("div",{className:"home-why__copy",children:n.jsxs("div",{className:"home-why__copy-inner","data-reveal":!0,children:[n.jsx("span",{className:"dh-kicker",children:"Why Choose Us"}),n.jsx("h2",{className:"dh-h2",children:"Excellence in Mental Wellness & Recovery Support"}),n.jsx("p",{className:"home-why__intro",children:"We combine clinical expertise with compassionate care to deliver comprehensive mental health services designed for long-term recovery, emotional resilience, and personal empowerment."})]})})]}),n.jsx("div",{className:"dh-container home-why__points",children:n.jsx("ol",{className:"home-why__list",children:e.map((t,i)=>n.jsxs("li",{className:"home-why__item","data-reveal":!0,style:{"--dh-reveal-delay":`${i*90}ms`},children:[n.jsx("span",{className:"home-why__rule","data-reveal":"rule",style:{"--dh-reveal-delay":`${i*90}ms`},"aria-hidden":"true"}),n.jsx("span",{className:"home-why__num","aria-hidden":"true",children:String(i+1).padStart(2,"0")}),n.jsx("p",{children:t})]},i))})})]})}const wn=()=>{const e=Math.random()>.5;let t=Math.floor(Math.random()*9)+1,i=Math.floor(Math.random()*9)+1;return!e&&i>t&&([t,i]=[i,t]),{a:t,b:i,op:e?"+":"−",answer:e?t+i:t-i}},Ei=f.forwardRef(({onValidChange:e,onAnswerChange:t,serverChallenge:i,onRefresh:s,className:a=""},r)=>{const[o,l]=f.useState(wn),[c,d]=f.useState(""),[h,u]=f.useState(!1),p=i?{a:i.a,b:i.b,op:i.op==="+"?"+":"−",answer:i.op==="+"?i.a+i.b:i.a-i.b}:o,m=c.trim()!==""&&Number(c)===p.answer,g=f.useRef(e),x=f.useRef(t),y=f.useRef(s);f.useEffect(()=>{g.current=e,x.current=t,y.current=s}),f.useEffect(()=>{g.current?.(m)},[m]),f.useEffect(()=>{x.current?.(c)},[c]);const v=f.useCallback(()=>{y.current?y.current():l(wn()),d(""),u(!1)},[]);f.useImperativeHandle(r,()=>({regenerate:v}),[v]);const w=h&&c.trim()!==""&&!m;return n.jsxs("div",{className:`captcha-field ${a}`,children:[n.jsx("style",{children:`
        .captcha-field { display: flex; flex-direction: column; gap: 8px; }
        .captcha-field > label {
          font-size: 13.5px;
          font-weight: 600;
          color: var(--dh-ink);
        }
        .captcha-row { display: flex; flex-wrap: wrap; align-items: stretch; gap: 10px; }
        .captcha-chip {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
          min-height: 52px;
          padding: 0 16px;
          border-radius: var(--dh-radius);
          background: var(--dh-paper);
          border: 1px solid var(--dh-line-strong);
          font-family: var(--dh-font-display);
          font-size: 18px;
          font-weight: 650;
          font-variant-numeric: tabular-nums;
          color: var(--dh-ink);
          user-select: none;
        }
        .captcha-chip .op { color: var(--dh-muted); font-family: var(--dh-font-sans); font-size: 16px; }
        .captcha-chip .q { color: var(--dh-accent-ink); }
        .captcha-input-wrap { position: relative; flex: 1 1 140px; min-width: 0; }
  .captcha-input-wrap + .captcha-refresh { min-height: 52px; }
        .captcha-input-wrap input {
          width: 100%;
          height: 100%;
          min-height: 52px;
          padding: 13px 40px 13px 16px;
          border: 1px solid var(--dh-line-strong);
          border-radius: var(--dh-radius);
          background: #fff;
          font-family: var(--dh-font-sans);
          font-size: 15.5px;
          color: var(--dh-ink);
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .captcha-input-wrap input::placeholder { color: #8797a8; }
        .captcha-input-wrap input:focus {
          outline: none;
          border-color: var(--dh-brand);
          box-shadow: 0 0 0 4px rgba(11, 64, 119, 0.12);
        }
        .captcha-input-wrap input.valid { border-color: var(--dh-success); }
        .captcha-input-wrap input.error { border-color: var(--dh-crisis); }
        .captcha-check {
          position: absolute;
          right: 14px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--dh-success);
        }
        .captcha-refresh {
          width: 52px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border: 1px solid var(--dh-line-strong);
          border-radius: var(--dh-radius);
          background: #fff;
          color: var(--dh-brand);
          cursor: pointer;
          transition: background-color 0.2s, border-color 0.2s, transform 0.3s var(--dh-ease);
        }
        .captcha-refresh:hover { background: var(--dh-sky-50); border-color: var(--dh-sky-200); }
        .captcha-refresh:active { transform: rotate(-30deg); }
        .captcha-error-text { margin: 0; font-size: 13px; font-weight: 500; color: var(--dh-crisis); }
      `}),n.jsx("label",{htmlFor:"captcha-answer",children:"Security check"}),n.jsxs("div",{className:"captcha-row",children:[n.jsxs("div",{className:"captcha-chip",children:[n.jsx("span",{children:p.a}),n.jsx("span",{className:"op",children:p.op}),n.jsx("span",{children:p.b}),n.jsx("span",{className:"op",children:"="}),n.jsx("span",{className:"q",children:"?"})]}),n.jsxs("div",{className:"captcha-input-wrap",children:[n.jsx("input",{id:"captcha-answer",type:"text",inputMode:"numeric",autoComplete:"off",placeholder:"Answer","aria-invalid":w,value:c,onChange:b=>d(b.target.value.replace(/[^\d-]/g,"")),onBlur:()=>u(!0),className:w?"error":m?"valid":""}),m&&n.jsx(Ai,{size:18,className:"captcha-check"})]}),n.jsx("button",{type:"button",onClick:v,"aria-label":"Get a new question",title:"Get a new question",className:"captcha-refresh",children:n.jsx(ir,{size:16})})]}),w&&n.jsx("p",{className:"captcha-error-text",children:"Incorrect answer — please try again."})]})});Ei.displayName="MathCaptcha";const Xs=["OMHC Services","PRP Program","Family Counseling","Personal Counseling"],ni=[{value:"",label:"No preference"},{value:"morning",label:"Morning"},{value:"afternoon",label:"Afternoon"},{value:"evening",label:"Evening"}],Zs="America/New_York",si=["name","email","phone","service","date","time","message"],tl=/^[\p{L}\p{M}][\p{L}\p{M}'’ .,-]*$/u,il=/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/,nl=/^\+?[0-9\s().-]+$/,sl=/^(\d{4})-(\d{2})-(\d{2})$/;function Js(e=Zs,t=new Date){const i=Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:e,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(t).map(s=>[s.type,s.value]));return`${i.year}-${i.month}-${i.day}`}function Qs(e,t){const[i,s,a]=e.split("-").map(Number);return new Date(Date.UTC(i,s-1,a+t)).toISOString().slice(0,10)}function ea(e){const t=sl.exec(e);if(!t)return!1;const[i,s,a]=[+t[1],+t[2],+t[3]],r=new Date(Date.UTC(i,s-1,a));return r.getUTCFullYear()===i&&r.getUTCMonth()===s-1&&r.getUTCDate()===a}const Se=e=>typeof e=="string"?e.trim().replace(/\s+/g," "):"";function yt(e){return{name:Se(e.name),email:Se(e.email).toLowerCase(),phone:Se(e.phone),service:Se(e.service),date:Se(e.date),time:Se(e.time).toLowerCase(),message:typeof e.message=="string"?e.message.replace(/\r\n?/g,`
`).trim():""}}function xt(e,t,{now:i=new Date}={}){const s=yt(t);switch(e){case"name":return s.name?s.name.length<2?"Please enter your full name (at least 2 characters).":s.name.length>100?"Please keep your name under 100 characters.":tl.test(s.name)?"":"Please use letters, spaces, apostrophes, hyphens or periods only.":"Please enter your full name.";case"email":{const a=s.email.split("@")[0]||"";return s.email?s.email.length>254||a.length>64||s.email.includes("..")||!il.test(s.email)?"Please enter a valid email address, for example name@example.com.":"":"Please enter your email address."}case"phone":{const a=s.phone.replace(/\D/g,"");return s.phone?s.phone.length>25||!nl.test(s.phone)?"Please enter a valid phone number, using digits and optionally + ( ) - or spaces.":(s.phone.startsWith("+")?a.length<8||a.length>15:a.length<10||a.length>15)?"Please enter a valid phone number: 10 digits for US numbers (e.g. 410-555-0123), or + and your country code.":"":"Please enter your phone number."}case"service":return s.service?Xs.includes(s.service)?"":"Please choose a service from the list.":"Please choose a service.";case"date":{const a=Js(Zs,i);return s.date?ea(s.date)?s.date<a?"The preferred date can't be in the past.":s.date>Qs(a,365)?"Please choose a date within the next 12 months.":"":"Please choose a valid date.":"Please choose your preferred appointment date."}case"time":return s.time&&!ni.some(a=>a.value===s.time)?"Please choose a preferred time from the list.":"";case"message":return s.message.length>2e3?"Please keep your message under 2,000 characters.":"";default:return""}}function al(e,t){const i={};for(const s of si){const a=xt(s,e,t);a&&(i[s]=a)}return i}function bt(){return globalThis.crypto?.randomUUID?`book-${globalThis.crypto.randomUUID()}`:`book-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,12)}${Math.random().toString(36).slice(2,12)}`}function ol(e){if(!ea(e||""))return e||"";const[t,i,s]=e.split("-").map(Number);return new Date(Date.UTC(t,i-1,s)).toLocaleDateString("en-US",{timeZone:"UTC",weekday:"long",month:"long",day:"numeric",year:"numeric"})}const wt="website";function ta(e,t){const[i,s]=f.useState({token:"",challenge:null}),[a,r]=f.useState(0);f.useEffect(()=>{let l=!0;return fetch(`${e}/api/appointment/form-token?form=${encodeURIComponent(t)}`,{headers:{Accept:"application/json"},cache:"no-store"}).then(c=>c.ok?c.json():null).then(c=>{l&&s(c?.token&&c.challenge?{token:c.token,challenge:c.challenge}:{token:"",challenge:null})}).catch(()=>l&&s({token:"",challenge:null})),()=>{l=!1}},[e,t,a]);const o=f.useCallback(()=>r(l=>l+1),[]);return{...i,refresh:o}}const ia={position:"absolute",left:"-10000px",top:"auto",width:1,height:1,overflow:"hidden"},rl=["name","email","phone","message"];function jn(e){const t={};for(const s of["name","email","phone"]){const a=xt(s,e);a&&(t[s]=a)}const i=(e.message||"").trim();return i?i.length>2e3&&(t.message="Please keep your message under 2,000 characters."):t.message="Please tell us how we can help.",t}const ll=`
  .home-contact__grid { align-items: start; }

  .home-contact__intro { margin-top: 24px; max-width: 46ch; }

  .home-contact__channels {
    margin: 40px 0 0;
    padding: 0;
    list-style: none;
    border-top: 1px solid var(--dh-line);
  }

  .home-channel {
    display: grid;
    grid-template-columns: 24px minmax(0, 1fr) auto;
    gap: 16px;
    align-items: start;
    padding: 20px 0;
    border-bottom: 1px solid var(--dh-line);
    color: var(--dh-ink);
    text-decoration: none;
  }

  .home-channel__icon { padding-top: 2px; color: var(--dh-dove); }

  .home-channel__text {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    font-size: 16.5px;
    font-weight: 600;
    line-height: 1.45;
    overflow-wrap: break-word;
    transition: color 0.2s;
  }

  .home-channel__label {
    font-size: 12.5px;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--dh-muted);
  }

  .home-channel__go { padding-top: 22px; color: var(--dh-muted); transition: transform 0.25s var(--dh-ease), color 0.2s; }
  .home-channel:hover .home-channel__text { color: var(--dh-brand); }
  .home-channel:hover .home-channel__go { color: var(--dh-brand); transform: translateX(3px); }

  @media (max-width: 520px) {
    .home-channel { grid-template-columns: 22px minmax(0, 1fr); }
    .home-channel__go { display: none; }
    .home-channel__text { font-size: 15px; }
  }

  .home-contact { background: var(--dh-paper); }
  .home-contact .home-channel { border-color: var(--dh-line-strong); }

  .home-contact__card {
    position: relative;
    padding: clamp(24px, 3.5vw, 48px);
    border: 1px solid var(--dh-line);
    border-top: 3px solid var(--dh-brand);
    border-radius: var(--dh-radius-lg);
    background: #fff;
    box-shadow: 0 40px 80px -50px rgba(15, 37, 64, 0.35);
  }

  .home-contact__form-title {
    margin-bottom: 26px;
    padding-bottom: 20px;
    border-bottom: 1px solid var(--dh-line);
    font-family: var(--dh-font-serif);
    font-size: 1.75rem;
    font-weight: 400;
    letter-spacing: -0.015em;
  }
`;function cl(){const e="https://dovehealthservices.onrender.com",[t,i]=f.useState({name:"",email:"",phone:"",message:""}),[s,a]=f.useState(!1),[r,o]=f.useState("idle"),[l,c]=f.useState({}),[d,h]=f.useState(""),u=f.useRef(bt()),p=f.useRef(null),[m,g]=f.useState(!1),[x,y]=f.useState(""),[v,w]=f.useState(""),b=ta(e,"enquiry");function j(T){const N={...t,[T.target.name]:T.target.value};i(N),l[T.target.name]&&c(jn(N))}async function k(T){if(T.preventDefault(),s||!m)return;const N=jn(t);if(c(N),Object.keys(N).length){document.getElementById(`gi-${rl.find(S=>N[S])}`)?.focus();return}a(!0),o("idle"),h("");try{const{name:S,email:C,phone:R,message:G}=yt(t),oe=await fetch(`${e}/api/enquiry`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:S,email:C,phone:R,message:G,idempotencyKey:u.current,formToken:b.token||void 0,captchaAnswer:x,[wt]:v})}),fe=await oe.json().catch(()=>null);if(oe.status===400&&fe?.errors){c(fe.errors),o("error"),h("Please check the highlighted fields.");return}if(!oe.ok)throw new Error(fe?.message||"Request failed");i({name:"",email:"",phone:"",message:""}),c({}),u.current=bt(),o("success"),p.current?.regenerate(),g(!1)}catch{o("error")}finally{a(!1)}}return n.jsxs("section",{className:"dh-section home-contact",children:[n.jsx("style",{children:ll}),n.jsxs("div",{className:"dh-container dh-grid home-contact__grid",children:[n.jsxs("div",{className:"dh-col-5","data-reveal":!0,children:[n.jsx("span",{className:"dh-kicker",children:"Get in Touch"}),n.jsx("h2",{className:"dh-h2",children:"Need immediate mental health support?"}),n.jsx("p",{className:"dh-lead home-contact__intro",children:"If you or your loved one is facing an urgent mental health concern, our experienced professionals are ready to provide guidance, reassurance, and compassionate care."}),n.jsxs("div",{className:"home-contact__channels",children:[n.jsxs("a",{href:"tel:+14109882335",className:"home-channel",children:[n.jsx("div",{className:"home-channel__icon",children:n.jsx(ke,{size:20})}),n.jsxs("span",{className:"home-channel__text",children:[n.jsx("span",{className:"home-channel__label",children:"Call"}),"+1 (410) 988-2335"]}),n.jsx("span",{className:"home-channel__go","aria-hidden":"true",children:n.jsx(Y,{})})]}),n.jsxs("a",{href:"mailto:careteam@dovehealthservices.com",className:"home-channel",children:[n.jsx("div",{className:"home-channel__icon",children:n.jsx(Pi,{size:20})}),n.jsxs("span",{className:"home-channel__text",children:[n.jsx("span",{className:"home-channel__label",children:"Email"}),"careteam@dovehealthservices.com"]}),n.jsx("span",{className:"home-channel__go","aria-hidden":"true",children:n.jsx(Y,{})})]}),n.jsxs("a",{href:"https://www.google.com/maps/search/?api=1&query=2101+St+Paul+St+Baltimore+MD+21218",target:"_blank",rel:"noopener noreferrer",className:"home-channel",children:[n.jsx("div",{className:"home-channel__icon",children:n.jsx(Ni,{size:20})}),n.jsxs("span",{className:"home-channel__text",children:[n.jsx("span",{className:"home-channel__label",children:"Visit us"}),"2101 St Paul St, 1st FL, Baltimore MD 21218"]}),n.jsx("span",{className:"home-channel__go","aria-hidden":"true",children:n.jsx(Y,{})})]})]})]}),n.jsxs("div",{className:"dh-col-6 dh-col-start-7 home-contact__card","data-reveal":!0,style:{"--dh-reveal-delay":"100ms"},children:[n.jsx("h3",{className:"dh-h3 home-contact__form-title",children:"Request an appointment"}),n.jsxs("form",{onSubmit:k,noValidate:!0,className:"dh-form",children:[n.jsxs("div",{className:"dh-field",children:[n.jsx("label",{className:"dh-label",htmlFor:"gi-name",children:"Full name"}),n.jsx("input",{id:"gi-name",name:"name",value:t.name,onChange:j,type:"text",placeholder:"Full name",required:!0,className:"dh-input","aria-invalid":l.name?"true":void 0,"aria-describedby":l.name?"gi-name-err":void 0}),l.name&&n.jsx("p",{id:"gi-name-err",className:"dh-alert dh-alert--error",role:"alert",style:{padding:"6px 10px",fontSize:13},children:l.name})]}),n.jsxs("div",{className:"dh-form-row",children:[n.jsxs("div",{className:"dh-field",children:[n.jsx("label",{className:"dh-label",htmlFor:"gi-email",children:"Email address"}),n.jsx("input",{id:"gi-email",name:"email",value:t.email,onChange:j,type:"email",placeholder:"Email address",required:!0,className:"dh-input","aria-invalid":l.email?"true":void 0,"aria-describedby":l.email?"gi-email-err":void 0}),l.email&&n.jsx("p",{id:"gi-email-err",className:"dh-alert dh-alert--error",role:"alert",style:{padding:"6px 10px",fontSize:13},children:l.email})]}),n.jsxs("div",{className:"dh-field",children:[n.jsx("label",{className:"dh-label",htmlFor:"gi-phone",children:"Phone number"}),n.jsx("input",{id:"gi-phone",name:"phone",value:t.phone,onChange:j,type:"tel",placeholder:"Phone number",required:!0,className:"dh-input","aria-invalid":l.phone?"true":void 0,"aria-describedby":l.phone?"gi-phone-err":void 0}),l.phone&&n.jsx("p",{id:"gi-phone-err",className:"dh-alert dh-alert--error",role:"alert",style:{padding:"6px 10px",fontSize:13},children:l.phone})]})]}),n.jsxs("div",{className:"dh-field",children:[n.jsx("label",{className:"dh-label",htmlFor:"gi-message",children:"How can we help you?"}),n.jsx("textarea",{id:"gi-message",name:"message",value:t.message,onChange:j,placeholder:"How can we help you?",rows:"4",maxLength:2e3,required:!0,className:"dh-input","aria-invalid":l.message?"true":void 0,"aria-describedby":l.message?"gi-message-err":void 0}),l.message&&n.jsx("p",{id:"gi-message-err",className:"dh-alert dh-alert--error",role:"alert",style:{padding:"6px 10px",fontSize:13},children:l.message})]}),n.jsxs("div",{style:ia,"aria-hidden":"true",children:[n.jsx("label",{htmlFor:"gi-website",children:"Website"}),n.jsx("input",{id:"gi-website",name:wt,type:"text",tabIndex:-1,autoComplete:"off",value:v,onChange:T=>w(T.target.value)})]}),n.jsx(Ei,{ref:p,serverChallenge:b.challenge,onRefresh:b.refresh,onAnswerChange:y,onValidChange:g,className:"dh-field"}),n.jsx("button",{type:"submit",className:"dh-btn dh-btn--primary dh-btn--block",disabled:s||!m,children:s?"Sending...":n.jsxs(n.Fragment,{children:[n.jsx(Ci,{size:16}),"Get appointment"]})}),r==="success"&&n.jsxs("p",{className:"dh-alert dh-alert--success",role:"status",children:[n.jsx(Ai,{size:16}),"Thanks! We've received your request and will reach out shortly."]}),r==="error"&&n.jsxs("p",{className:"dh-alert dh-alert--error",role:"alert",children:[n.jsx(ct,{size:16}),d||"Something went wrong. Please try again or call us directly."]})]})]})]})]})}function dl(){return n.jsxs(n.Fragment,{children:[n.jsx($r,{}),n.jsx(Kr,{}),n.jsx(Zr,{}),n.jsx(el,{}),n.jsx(cl,{})]})}function pe({breadcrumb:e,eyebrow:t,title:i,children:s,image:a}){const r=e?e.split(">").map(l=>l.trim()):null,o=n.jsxs(n.Fragment,{children:[r&&n.jsx("nav",{"aria-label":"Breadcrumb",children:n.jsx("ol",{className:"dh-breadcrumb",children:r.map((l,c)=>n.jsxs("li",{children:[c>0&&n.jsx("span",{className:"sep","aria-hidden":"true",children:"/"}),n.jsx("span",{children:l})]},l))})}),t&&n.jsx("p",{className:"dh-kicker",children:t})]});return a?n.jsx("section",{className:"dh-page-head dh-page-head--media",children:n.jsxs("div",{className:"dh-page-head__layout",children:[n.jsxs("div",{className:"dh-page-head__text",children:[o,n.jsx("h1",{className:"dh-h1 dh-page-head__title",children:i}),s&&n.jsx("p",{className:"dh-lead dh-page-head__sub",children:s})]}),n.jsx("figure",{className:"dh-page-head__media",style:{"--dh-focus":a.focus||"50% 40%"},children:n.jsx("img",{src:a.src,alt:a.alt||"",fetchPriority:"high",decoding:"async"})})]})}):n.jsxs("section",{className:"dh-page-head",children:[n.jsx("span",{className:"dh-dove-mark dh-page-head__mark","aria-hidden":"true"}),n.jsxs("div",{className:"dh-container dh-page-head__inner",children:[o,n.jsxs("div",{className:"dh-grid dh-page-head__grid",children:[n.jsx("h1",{className:`dh-h1 dh-page-head__title ${s?"dh-col-7":"dh-col-8"}`,children:i}),s&&n.jsx("p",{className:"dh-lead dh-page-head__sub dh-col-5",children:s})]})]})]})}const hl="/assets/therapy3-Bk73p0f3.webp",_n="/assets/therapy3-1200-B1UZAGBn.webp",ul="/assets/therapy2-Dwp9jND4.jpg",pl="/assets/accreditation-seal-wqXzyO8Z.webp",ml=`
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
`;function fl(){return n.jsxs("div",{className:"about-page",children:[n.jsx("style",{children:ml}),n.jsx(pe,{breadcrumb:"Dove Health > About us",title:"About Dove Health",image:{src:ul,alt:"Therapy session at Dove Health",ratio:"4 / 3",focus:"62% 35%"}}),n.jsx("section",{className:"dh-section about-who",children:n.jsxs("div",{className:"dh-container dh-grid",children:[n.jsx("div",{className:"dh-col-4 about-who__title","data-reveal":!0,children:n.jsx("h2",{className:"dh-h2",children:"Who we are"})}),n.jsxs("div",{className:"dh-col-8","data-reveal":!0,style:{"--dh-reveal-delay":"80ms"},children:[n.jsx("p",{className:"dh-statement about-who__statement",children:"Dove Health (Dove Healthcare Services, LLC) is a certified outpatient mental health clinic provider approved by the Maryland Department of Behavioral Health Administration (BHA). We provide comprehensive psychiatric rehabilitation and outpatient mental health services to individuals across Maryland."}),n.jsx("div",{className:"dh-prose",children:n.jsx("p",{children:"Our mission is to empower individuals facing mental health challenges by delivering personalized, compassionate, and evidence-based care."})})]})]})}),n.jsxs("section",{className:"about-mission dh-on-dark",children:[n.jsx("span",{className:"dh-dove-mark about-mission__mark","aria-hidden":"true"}),n.jsxs("div",{className:"dh-container","data-reveal":!0,children:[n.jsx("h2",{className:"dh-kicker about-mission__label",children:"Our mission"}),n.jsxs("p",{className:"about-mission__quote",children:["To provide compassionate, high-quality behavioral healthcare that empowers individuals to live ",n.jsx("em",{children:"independent and fulfilling lives."})]})]})]}),n.jsx("section",{className:"dh-section",children:n.jsxs("div",{className:"dh-container dh-grid about-programs",children:[n.jsx("figure",{className:"dh-figure dh-col-6 about-programs__figure",children:n.jsx("div",{className:"dh-frame","data-reveal":"image",children:n.jsx("img",{src:_n,srcSet:`${_n} 1200w, ${hl} 2048w`,sizes:"(min-width: 960px) 50vw, 100vw",alt:"Programs and services at Dove Health",width:1200,height:800,loading:"lazy",decoding:"async"})})}),n.jsxs("div",{className:"dh-col-5 dh-col-start-8","data-reveal":!0,style:{"--dh-reveal-delay":"80ms"},children:[n.jsx("h2",{className:"dh-h2",children:"Our programs and services"}),n.jsxs("div",{className:"dh-prose",children:[n.jsx("p",{children:"We offer Psychiatric Rehabilitation Program (PRP), Outpatient Mental Health Clinic (OMHC), and Behavioral Support Services."}),n.jsx("p",{children:"Our experienced professionals help individuals achieve stability, independence, and improved quality of life."})]})]})]})}),n.jsx("section",{className:"dh-section dh-section--tight",style:{paddingTop:0},children:n.jsx("div",{className:"dh-container",children:n.jsxs("div",{className:"about-accred","data-reveal":!0,children:[n.jsx("img",{className:"about-accred__seal",src:pl,alt:"Joint Commission accreditation seal",loading:"lazy",decoding:"async"}),n.jsxs("div",{children:[n.jsxs("span",{className:"about-accred__tag",children:[n.jsx(At,{size:16,"aria-hidden":"true"}),"Joint Commission accredited"]}),n.jsx("h2",{className:"dh-h2",children:"Joint Commission accreditation"}),n.jsxs("div",{className:"dh-prose",children:[n.jsx("p",{children:"Dove Health has earned accreditation from The Joint Commission, the nation's leading healthcare quality organization."}),n.jsx("p",{children:"This reflects our commitment to providing safe, high-quality mental health services."})]})]})]})})})]})}const na=f.createContext({});function gl(e){const t=f.useRef(null);return t.current===null&&(t.current=e()),t.current}const sa=typeof window<"u",vl=sa?f.useLayoutEffect:f.useEffect,Ri=f.createContext(null);function Vi(e,t){e.indexOf(t)===-1&&e.push(t)}function Ii(e,t){const i=e.indexOf(t);i>-1&&e.splice(i,1)}const se=(e,t,i)=>i>t?t:i<e?e:i;let Li=()=>{};const ae={},aa=e=>/^-?(?:\d+(?:\.\d+)?|\.\d+)$/u.test(e);function oa(e){return typeof e=="object"&&e!==null}const ra=e=>/^0[^.\s]+$/u.test(e);function Bi(e){let t;return()=>(t===void 0&&(t=e()),t)}const Z=e=>e,yl=(e,t)=>i=>t(e(i)),Qe=(...e)=>e.reduce(yl),Ge=(e,t,i)=>{const s=t-e;return s===0?1:(i-e)/s};class Oi{constructor(){this.subscriptions=[]}add(t){return Vi(this.subscriptions,t),()=>Ii(this.subscriptions,t)}notify(t,i,s){const a=this.subscriptions.length;if(a)if(a===1)this.subscriptions[0](t,i,s);else for(let r=0;r<a;r++){const o=this.subscriptions[r];o&&o(t,i,s)}}getSize(){return this.subscriptions.length}clear(){this.subscriptions.length=0}}const ie=e=>e*1e3,X=e=>e/1e3;function la(e,t){return t?e*(1e3/t):0}const ca=(e,t,i)=>(((1-3*i+3*t)*e+(3*i-6*t))*e+3*t)*e,xl=1e-7,bl=12;function wl(e,t,i,s,a){let r,o,l=0;do o=t+(i-t)/2,r=ca(o,s,a)-e,r>0?i=o:t=o;while(Math.abs(r)>xl&&++l<bl);return o}function et(e,t,i,s){if(e===t&&i===s)return Z;const a=r=>wl(r,0,1,e,i);return r=>r===0||r===1?r:ca(a(r),t,s)}const da=e=>t=>t<=.5?e(2*t)/2:(2-e(2*(1-t)))/2,ha=e=>t=>1-e(1-t),ua=et(.33,1.53,.69,.99),zi=ha(ua),pa=da(zi),ma=e=>(e*=2)<1?.5*zi(e):.5*(2-Math.pow(2,-10*(e-1))),Fi=e=>1-Math.sin(Math.acos(e)),fa=ha(Fi),ga=da(Fi),jl=et(.42,0,1,1),_l=et(0,0,.58,1),va=et(.42,0,.58,1),kl=e=>Array.isArray(e)&&typeof e[0]!="number",ya=e=>Array.isArray(e)&&typeof e[0]=="number",Sl={linear:Z,easeIn:jl,easeInOut:va,easeOut:_l,circIn:Fi,circInOut:ga,circOut:fa,backIn:zi,backInOut:pa,backOut:ua,anticipate:ma},Tl=e=>typeof e=="string",kn=e=>{if(ya(e)){Li(e.length===4);const[t,i,s,a]=e;return et(t,i,s,a)}else if(Tl(e))return Sl[e];return e},ot=["setup","read","resolveKeyframes","preUpdate","update","preRender","render","postRender"];function Pl(e,t){let i=new Set,s=new Set,a=!1,r=!1;const o=new WeakSet;let l={delta:0,timestamp:0,isProcessing:!1};function c(h){o.has(h)&&(d.schedule(h),e()),h(l)}const d={schedule:(h,u=!1,p=!1)=>{const g=p&&a?i:s;return u&&o.add(h),g.has(h)||g.add(h),h},cancel:h=>{s.delete(h),o.delete(h)},process:h=>{if(l=h,a){r=!0;return}a=!0,[i,s]=[s,i],i.forEach(c),i.clear(),a=!1,r&&(r=!1,d.process(h))}};return d}const Nl=40;function xa(e,t){let i=!1,s=!0;const a={delta:0,timestamp:0,isProcessing:!1},r=()=>i=!0,o=ot.reduce((b,j)=>(b[j]=Pl(r),b),{}),{setup:l,read:c,resolveKeyframes:d,preUpdate:h,update:u,preRender:p,render:m,postRender:g}=o,x=()=>{const b=ae.useManualTiming?a.timestamp:performance.now();i=!1,ae.useManualTiming||(a.delta=s?1e3/60:Math.max(Math.min(b-a.timestamp,Nl),1)),a.timestamp=b,a.isProcessing=!0,l.process(a),c.process(a),d.process(a),h.process(a),u.process(a),p.process(a),m.process(a),g.process(a),a.isProcessing=!1,i&&t&&(s=!1,e(x))},y=()=>{i=!0,s=!0,a.isProcessing||e(x)};return{schedule:ot.reduce((b,j)=>{const k=o[j];return b[j]=(T,N=!1,S=!1)=>(i||y(),k.schedule(T,N,S)),b},{}),cancel:b=>{for(let j=0;j<ot.length;j++)o[ot[j]].cancel(b)},state:a,steps:o}}const{schedule:M,cancel:he,state:W,steps:Vt}=xa(typeof requestAnimationFrame<"u"?requestAnimationFrame:Z,!0);let dt;function Cl(){dt=void 0}const U={now:()=>(dt===void 0&&U.set(W.isProcessing||ae.useManualTiming?W.timestamp:performance.now()),dt),set:e=>{dt=e,queueMicrotask(Cl)}},ba=e=>t=>typeof t=="string"&&t.startsWith(e),wa=ba("--"),Al=ba("var(--"),Hi=e=>Al(e)?Ml.test(e.split("/*")[0].trim()):!1,Ml=/var\(--(?:[\w-]+\s*|[\w-]+\s*,(?:\s*[^)(\s]|\s*\((?:[^)(]|\([^)(]*\))*\))+\s*)\)$/iu;function Sn(e){return typeof e!="string"?!1:e.split("/*")[0].includes("var(--")}const Ve={test:e=>typeof e=="number",parse:parseFloat,transform:e=>e},Ke={...Ve,transform:e=>se(0,1,e)},rt={...Ve,default:1},We=e=>Math.round(e*1e5)/1e5,Wi=/-?(?:\d+(?:\.\d+)?|\.\d+)/gu;function Dl(e){return e==null}const El=/^(?:#[\da-f]{3,8}|(?:rgb|hsl)a?\((?:-?[\d.]+%?[,\s]+){2}-?[\d.]+%?\s*(?:[,/]\s*)?(?:\b\d+(?:\.\d+)?|\.\d+)?%?\))$/iu,qi=(e,t)=>i=>!!(typeof i=="string"&&El.test(i)&&i.startsWith(e)||t&&!Dl(i)&&Object.prototype.hasOwnProperty.call(i,t)),ja=(e,t,i)=>s=>{if(typeof s!="string")return s;const[a,r,o,l]=s.match(Wi);return{[e]:parseFloat(a),[t]:parseFloat(r),[i]:parseFloat(o),alpha:l!==void 0?parseFloat(l):1}},Rl=e=>se(0,255,e),It={...Ve,transform:e=>Math.round(Rl(e))},we={test:qi("rgb","red"),parse:ja("red","green","blue"),transform:({red:e,green:t,blue:i,alpha:s=1})=>"rgba("+It.transform(e)+", "+It.transform(t)+", "+It.transform(i)+", "+We(Ke.transform(s))+")"};function Vl(e){let t="",i="",s="",a="";return e.length>5?(t=e.substring(1,3),i=e.substring(3,5),s=e.substring(5,7),a=e.substring(7,9)):(t=e.substring(1,2),i=e.substring(2,3),s=e.substring(3,4),a=e.substring(4,5),t+=t,i+=i,s+=s,a+=a),{red:parseInt(t,16),green:parseInt(i,16),blue:parseInt(s,16),alpha:a?parseInt(a,16)/255:1}}const ai={test:qi("#"),parse:Vl,transform:we.transform},tt=e=>({test:t=>typeof t=="string"&&t.endsWith(e)&&t.split(" ").length===1,parse:parseFloat,transform:t=>`${t}${e}`}),ce=tt("deg"),ne=tt("%"),_=tt("px"),Il=tt("vh"),Ll=tt("vw"),Tn={...ne,parse:e=>ne.parse(e)/100,transform:e=>ne.transform(e*100)},Ne={test:qi("hsl","hue"),parse:ja("hue","saturation","lightness"),transform:({hue:e,saturation:t,lightness:i,alpha:s=1})=>"hsla("+Math.round(e)+", "+ne.transform(We(t))+", "+ne.transform(We(i))+", "+We(Ke.transform(s))+")"},B={test:e=>we.test(e)||ai.test(e)||Ne.test(e),parse:e=>we.test(e)?we.parse(e):Ne.test(e)?Ne.parse(e):ai.parse(e),transform:e=>typeof e=="string"?e:e.hasOwnProperty("red")?we.transform(e):Ne.transform(e),getAnimatableNone:e=>{const t=B.parse(e);return t.alpha=0,B.transform(t)}},Bl=/(?:#[\da-f]{3,8}|(?:rgb|hsl)a?\((?:-?[\d.]+%?[,\s]+){2}-?[\d.]+%?\s*(?:[,/]\s*)?(?:\b\d+(?:\.\d+)?|\.\d+)?%?\))/giu;function Ol(e){return isNaN(e)&&typeof e=="string"&&(e.match(Wi)?.length||0)+(e.match(Bl)?.length||0)>0}const _a="number",ka="color",zl="var",Fl="var(",Pn="${}",Hl=/var\s*\(\s*--(?:[\w-]+\s*|[\w-]+\s*,(?:\s*[^)(\s]|\s*\((?:[^)(]|\([^)(]*\))*\))+\s*)\)|#[\da-f]{3,8}|(?:rgb|hsl)a?\((?:-?[\d.]+%?[,\s]+){2}-?[\d.]+%?\s*(?:[,/]\s*)?(?:\b\d+(?:\.\d+)?|\.\d+)?%?\)|-?(?:\d+(?:\.\d+)?|\.\d+)/giu;function Xe(e){const t=e.toString(),i=[],s={color:[],number:[],var:[]},a=[];let r=0;const l=t.replace(Hl,c=>(B.test(c)?(s.color.push(r),a.push(ka),i.push(B.parse(c))):c.startsWith(Fl)?(s.var.push(r),a.push(zl),i.push(c)):(s.number.push(r),a.push(_a),i.push(parseFloat(c))),++r,Pn)).split(Pn);return{values:i,split:l,indexes:s,types:a}}function Sa(e){return Xe(e).values}function Ta(e){const{split:t,types:i}=Xe(e),s=t.length;return a=>{let r="";for(let o=0;o<s;o++)if(r+=t[o],a[o]!==void 0){const l=i[o];l===_a?r+=We(a[o]):l===ka?r+=B.transform(a[o]):r+=a[o]}return r}}const Wl=e=>typeof e=="number"?0:B.test(e)?B.getAnimatableNone(e):e;function ql(e){const t=Sa(e);return Ta(e)(t.map(Wl))}const ue={test:Ol,parse:Sa,createTransformer:Ta,getAnimatableNone:ql};function Lt(e,t,i){return i<0&&(i+=1),i>1&&(i-=1),i<1/6?e+(t-e)*6*i:i<1/2?t:i<2/3?e+(t-e)*(2/3-i)*6:e}function Ul({hue:e,saturation:t,lightness:i,alpha:s}){e/=360,t/=100,i/=100;let a=0,r=0,o=0;if(!t)a=r=o=i;else{const l=i<.5?i*(1+t):i+t-i*t,c=2*i-l;a=Lt(c,l,e+1/3),r=Lt(c,l,e),o=Lt(c,l,e-1/3)}return{red:Math.round(a*255),green:Math.round(r*255),blue:Math.round(o*255),alpha:s}}function jt(e,t){return i=>i>0?t:e}const V=(e,t,i)=>e+(t-e)*i,Bt=(e,t,i)=>{const s=e*e,a=i*(t*t-s)+s;return a<0?0:Math.sqrt(a)},$l=[ai,we,Ne],Yl=e=>$l.find(t=>t.test(e));function Nn(e){const t=Yl(e);if(!t)return!1;let i=t.parse(e);return t===Ne&&(i=Ul(i)),i}const Cn=(e,t)=>{const i=Nn(e),s=Nn(t);if(!i||!s)return jt(e,t);const a={...i};return r=>(a.red=Bt(i.red,s.red,r),a.green=Bt(i.green,s.green,r),a.blue=Bt(i.blue,s.blue,r),a.alpha=V(i.alpha,s.alpha,r),we.transform(a))},oi=new Set(["none","hidden"]);function Gl(e,t){return oi.has(e)?i=>i<=0?e:t:i=>i>=1?t:e}function Kl(e,t){return i=>V(e,t,i)}function Ui(e){return typeof e=="number"?Kl:typeof e=="string"?Hi(e)?jt:B.test(e)?Cn:Jl:Array.isArray(e)?Pa:typeof e=="object"?B.test(e)?Cn:Xl:jt}function Pa(e,t){const i=[...e],s=i.length,a=e.map((r,o)=>Ui(r)(r,t[o]));return r=>{for(let o=0;o<s;o++)i[o]=a[o](r);return i}}function Xl(e,t){const i={...e,...t},s={};for(const a in i)e[a]!==void 0&&t[a]!==void 0&&(s[a]=Ui(e[a])(e[a],t[a]));return a=>{for(const r in s)i[r]=s[r](a);return i}}function Zl(e,t){const i=[],s={color:0,var:0,number:0};for(let a=0;a<t.values.length;a++){const r=t.types[a],o=e.indexes[r][s[r]],l=e.values[o]??0;i[a]=l,s[r]++}return i}const Jl=(e,t)=>{const i=ue.createTransformer(t),s=Xe(e),a=Xe(t);return s.indexes.var.length===a.indexes.var.length&&s.indexes.color.length===a.indexes.color.length&&s.indexes.number.length>=a.indexes.number.length?oi.has(e)&&!a.values.length||oi.has(t)&&!s.values.length?Gl(e,t):Qe(Pa(Zl(s,a),a.values),i):jt(e,t)};function Na(e,t,i){return typeof e=="number"&&typeof t=="number"&&typeof i=="number"?V(e,t,i):Ui(e)(e,t)}const Ql=e=>{const t=({timestamp:i})=>e(i);return{start:(i=!0)=>M.update(t,i),stop:()=>he(t),now:()=>W.isProcessing?W.timestamp:U.now()}},Ca=(e,t,i=10)=>{let s="";const a=Math.max(Math.round(t/i),2);for(let r=0;r<a;r++)s+=Math.round(e(r/(a-1))*1e4)/1e4+", ";return`linear(${s.substring(0,s.length-2)})`},_t=2e4;function $i(e){let t=0;const i=50;let s=e.next(t);for(;!s.done&&t<_t;)t+=i,s=e.next(t);return t>=_t?1/0:t}function ec(e,t=100,i){const s=i({...e,keyframes:[0,t]}),a=Math.min($i(s),_t);return{type:"keyframes",ease:r=>s.next(a*r).value/t,duration:X(a)}}const tc=5;function Aa(e,t,i){const s=Math.max(t-tc,0);return la(i-e(s),t-s)}const I={stiffness:100,damping:10,mass:1,velocity:0,duration:800,bounce:.3,visualDuration:.3,restSpeed:{granular:.01,default:2},restDelta:{granular:.005,default:.5},minDuration:.01,maxDuration:10,minDamping:.05,maxDamping:1},Ot=.001;function ic({duration:e=I.duration,bounce:t=I.bounce,velocity:i=I.velocity,mass:s=I.mass}){let a,r,o=1-t;o=se(I.minDamping,I.maxDamping,o),e=se(I.minDuration,I.maxDuration,X(e)),o<1?(a=d=>{const h=d*o,u=h*e,p=h-i,m=ri(d,o),g=Math.exp(-u);return Ot-p/m*g},r=d=>{const u=d*o*e,p=u*i+i,m=Math.pow(o,2)*Math.pow(d,2)*e,g=Math.exp(-u),x=ri(Math.pow(d,2),o);return(-a(d)+Ot>0?-1:1)*((p-m)*g)/x}):(a=d=>{const h=Math.exp(-d*e),u=(d-i)*e+1;return-Ot+h*u},r=d=>{const h=Math.exp(-d*e),u=(i-d)*(e*e);return h*u});const l=5/e,c=sc(a,r,l);if(e=ie(e),isNaN(c))return{stiffness:I.stiffness,damping:I.damping,duration:e};{const d=Math.pow(c,2)*s;return{stiffness:d,damping:o*2*Math.sqrt(s*d),duration:e}}}const nc=12;function sc(e,t,i){let s=i;for(let a=1;a<nc;a++)s=s-e(s)/t(s);return s}function ri(e,t){return e*Math.sqrt(1-t*t)}const ac=["duration","bounce"],oc=["stiffness","damping","mass"];function An(e,t){return t.some(i=>e[i]!==void 0)}function rc(e){let t={velocity:I.velocity,stiffness:I.stiffness,damping:I.damping,mass:I.mass,isResolvedFromDuration:!1,...e};if(!An(e,oc)&&An(e,ac))if(e.visualDuration){const i=e.visualDuration,s=2*Math.PI/(i*1.2),a=s*s,r=2*se(.05,1,1-(e.bounce||0))*Math.sqrt(a);t={...t,mass:I.mass,stiffness:a,damping:r}}else{const i=ic(e);t={...t,...i,mass:I.mass},t.isResolvedFromDuration=!0}return t}function kt(e=I.visualDuration,t=I.bounce){const i=typeof e!="object"?{visualDuration:e,keyframes:[0,1],bounce:t}:e;let{restSpeed:s,restDelta:a}=i;const r=i.keyframes[0],o=i.keyframes[i.keyframes.length-1],l={done:!1,value:r},{stiffness:c,damping:d,mass:h,duration:u,velocity:p,isResolvedFromDuration:m}=rc({...i,velocity:-X(i.velocity||0)}),g=p||0,x=d/(2*Math.sqrt(c*h)),y=o-r,v=X(Math.sqrt(c/h)),w=Math.abs(y)<5;s||(s=w?I.restSpeed.granular:I.restSpeed.default),a||(a=w?I.restDelta.granular:I.restDelta.default);let b;if(x<1){const k=ri(v,x);b=T=>{const N=Math.exp(-x*v*T);return o-N*((g+x*v*y)/k*Math.sin(k*T)+y*Math.cos(k*T))}}else if(x===1)b=k=>o-Math.exp(-v*k)*(y+(g+v*y)*k);else{const k=v*Math.sqrt(x*x-1);b=T=>{const N=Math.exp(-x*v*T),S=Math.min(k*T,300);return o-N*((g+x*v*y)*Math.sinh(S)+k*y*Math.cosh(S))/k}}const j={calculatedDuration:m&&u||null,next:k=>{const T=b(k);if(m)l.done=k>=u;else{let N=k===0?g:0;x<1&&(N=k===0?ie(g):Aa(b,k,T));const S=Math.abs(N)<=s,C=Math.abs(o-T)<=a;l.done=S&&C}return l.value=l.done?o:T,l},toString:()=>{const k=Math.min($i(j),_t),T=Ca(N=>j.next(k*N).value,k,30);return k+"ms "+T},toTransition:()=>{}};return j}kt.applyToOptions=e=>{const t=ec(e,100,kt);return e.ease=t.ease,e.duration=ie(t.duration),e.type="keyframes",e};function li({keyframes:e,velocity:t=0,power:i=.8,timeConstant:s=325,bounceDamping:a=10,bounceStiffness:r=500,modifyTarget:o,min:l,max:c,restDelta:d=.5,restSpeed:h}){const u=e[0],p={done:!1,value:u},m=S=>l!==void 0&&S<l||c!==void 0&&S>c,g=S=>l===void 0?c:c===void 0||Math.abs(l-S)<Math.abs(c-S)?l:c;let x=i*t;const y=u+x,v=o===void 0?y:o(y);v!==y&&(x=v-u);const w=S=>-x*Math.exp(-S/s),b=S=>v+w(S),j=S=>{const C=w(S),R=b(S);p.done=Math.abs(C)<=d,p.value=p.done?v:R};let k,T;const N=S=>{m(p.value)&&(k=S,T=kt({keyframes:[p.value,g(p.value)],velocity:Aa(b,S,p.value),damping:a,stiffness:r,restDelta:d,restSpeed:h}))};return N(0),{calculatedDuration:null,next:S=>{let C=!1;return!T&&k===void 0&&(C=!0,j(S),N(S)),k!==void 0&&S>=k?T.next(S-k):(!C&&j(S),p)}}}function lc(e,t,i){const s=[],a=i||ae.mix||Na,r=e.length-1;for(let o=0;o<r;o++){let l=a(e[o],e[o+1]);if(t){const c=Array.isArray(t)?t[o]||Z:t;l=Qe(c,l)}s.push(l)}return s}function cc(e,t,{clamp:i=!0,ease:s,mixer:a}={}){const r=e.length;if(Li(r===t.length),r===1)return()=>t[0];if(r===2&&t[0]===t[1])return()=>t[1];const o=e[0]===e[1];e[0]>e[r-1]&&(e=[...e].reverse(),t=[...t].reverse());const l=lc(t,s,a),c=l.length,d=h=>{if(o&&h<e[0])return t[0];let u=0;if(c>1)for(;u<e.length-2&&!(h<e[u+1]);u++);const p=Ge(e[u],e[u+1],h);return l[u](p)};return i?h=>d(se(e[0],e[r-1],h)):d}function dc(e,t){const i=e[e.length-1];for(let s=1;s<=t;s++){const a=Ge(0,t,s);e.push(V(i,1,a))}}function hc(e){const t=[0];return dc(t,e.length-1),t}function uc(e,t){return e.map(i=>i*t)}function pc(e,t){return e.map(()=>t||va).splice(0,e.length-1)}function qe({duration:e=300,keyframes:t,times:i,ease:s="easeInOut"}){const a=kl(s)?s.map(kn):kn(s),r={done:!1,value:t[0]},o=uc(i&&i.length===t.length?i:hc(t),e),l=cc(o,t,{ease:Array.isArray(a)?a:pc(t,a)});return{calculatedDuration:e,next:c=>(r.value=l(c),r.done=c>=e,r)}}const mc=e=>e!==null;function Yi(e,{repeat:t,repeatType:i="loop"},s,a=1){const r=e.filter(mc),l=a<0||t&&i!=="loop"&&t%2===1?0:r.length-1;return!l||s===void 0?r[l]:s}const fc={decay:li,inertia:li,tween:qe,keyframes:qe,spring:kt};function Ma(e){typeof e.type=="string"&&(e.type=fc[e.type])}class Gi{constructor(){this.updateFinished()}get finished(){return this._finished}updateFinished(){this._finished=new Promise(t=>{this.resolve=t})}notifyFinished(){this.resolve()}then(t,i){return this.finished.then(t,i)}}const gc=e=>e/100;class Ki extends Gi{constructor(t){super(),this.state="idle",this.startTime=null,this.isStopped=!1,this.currentTime=0,this.holdTime=null,this.playbackSpeed=1,this.stop=()=>{const{motionValue:i}=this.options;i&&i.updatedAt!==U.now()&&this.tick(U.now()),this.isStopped=!0,this.state!=="idle"&&(this.teardown(),this.options.onStop?.())},this.options=t,this.initAnimation(),this.play(),t.autoplay===!1&&this.pause()}initAnimation(){const{options:t}=this;Ma(t);const{type:i=qe,repeat:s=0,repeatDelay:a=0,repeatType:r,velocity:o=0}=t;let{keyframes:l}=t;const c=i||qe;c!==qe&&typeof l[0]!="number"&&(this.mixKeyframes=Qe(gc,Na(l[0],l[1])),l=[0,100]);const d=c({...t,keyframes:l});r==="mirror"&&(this.mirroredGenerator=c({...t,keyframes:[...l].reverse(),velocity:-o})),d.calculatedDuration===null&&(d.calculatedDuration=$i(d));const{calculatedDuration:h}=d;this.calculatedDuration=h,this.resolvedDuration=h+a,this.totalDuration=this.resolvedDuration*(s+1)-a,this.generator=d}updateTime(t){const i=Math.round(t-this.startTime)*this.playbackSpeed;this.holdTime!==null?this.currentTime=this.holdTime:this.currentTime=i}tick(t,i=!1){const{generator:s,totalDuration:a,mixKeyframes:r,mirroredGenerator:o,resolvedDuration:l,calculatedDuration:c}=this;if(this.startTime===null)return s.next(0);const{delay:d=0,keyframes:h,repeat:u,repeatType:p,repeatDelay:m,type:g,onUpdate:x,finalKeyframe:y}=this.options;this.speed>0?this.startTime=Math.min(this.startTime,t):this.speed<0&&(this.startTime=Math.min(t-a/this.speed,this.startTime)),i?this.currentTime=t:this.updateTime(t);const v=this.currentTime-d*(this.playbackSpeed>=0?1:-1),w=this.playbackSpeed>=0?v<0:v>a;this.currentTime=Math.max(v,0),this.state==="finished"&&this.holdTime===null&&(this.currentTime=a);let b=this.currentTime,j=s;if(u){const S=Math.min(this.currentTime,a)/l;let C=Math.floor(S),R=S%1;!R&&S>=1&&(R=1),R===1&&C--,C=Math.min(C,u+1),!!(C%2)&&(p==="reverse"?(R=1-R,m&&(R-=m/l)):p==="mirror"&&(j=o)),b=se(0,1,R)*l}const k=w?{done:!1,value:h[0]}:j.next(b);r&&(k.value=r(k.value));let{done:T}=k;!w&&c!==null&&(T=this.playbackSpeed>=0?this.currentTime>=a:this.currentTime<=0);const N=this.holdTime===null&&(this.state==="finished"||this.state==="running"&&T);return N&&g!==li&&(k.value=Yi(h,this.options,y,this.speed)),x&&x(k.value),N&&this.finish(),k}then(t,i){return this.finished.then(t,i)}get duration(){return X(this.calculatedDuration)}get iterationDuration(){const{delay:t=0}=this.options||{};return this.duration+X(t)}get time(){return X(this.currentTime)}set time(t){t=ie(t),this.currentTime=t,this.startTime===null||this.holdTime!==null||this.playbackSpeed===0?this.holdTime=t:this.driver&&(this.startTime=this.driver.now()-t/this.playbackSpeed),this.driver?.start(!1)}get speed(){return this.playbackSpeed}set speed(t){this.updateTime(U.now());const i=this.playbackSpeed!==t;this.playbackSpeed=t,i&&(this.time=X(this.currentTime))}play(){if(this.isStopped)return;const{driver:t=Ql,startTime:i}=this.options;this.driver||(this.driver=t(a=>this.tick(a))),this.options.onPlay?.();const s=this.driver.now();this.state==="finished"?(this.updateFinished(),this.startTime=s):this.holdTime!==null?this.startTime=s-this.holdTime:this.startTime||(this.startTime=i??s),this.state==="finished"&&this.speed<0&&(this.startTime+=this.calculatedDuration),this.holdTime=null,this.state="running",this.driver.start()}pause(){this.state="paused",this.updateTime(U.now()),this.holdTime=this.currentTime}complete(){this.state!=="running"&&this.play(),this.state="finished",this.holdTime=null}finish(){this.notifyFinished(),this.teardown(),this.state="finished",this.options.onComplete?.()}cancel(){this.holdTime=null,this.startTime=0,this.tick(0),this.teardown(),this.options.onCancel?.()}teardown(){this.state="idle",this.stopDriver(),this.startTime=this.holdTime=null}stopDriver(){this.driver&&(this.driver.stop(),this.driver=void 0)}sample(t){return this.startTime=0,this.tick(t,!0)}attachTimeline(t){return this.options.allowFlatten&&(this.options.type="keyframes",this.options.ease="linear",this.initAnimation()),this.driver?.stop(),t.observe(this)}}function vc(e){for(let t=1;t<e.length;t++)e[t]??(e[t]=e[t-1])}const je=e=>e*180/Math.PI,ci=e=>{const t=je(Math.atan2(e[1],e[0]));return di(t)},yc={x:4,y:5,translateX:4,translateY:5,scaleX:0,scaleY:3,scale:e=>(Math.abs(e[0])+Math.abs(e[3]))/2,rotate:ci,rotateZ:ci,skewX:e=>je(Math.atan(e[1])),skewY:e=>je(Math.atan(e[2])),skew:e=>(Math.abs(e[1])+Math.abs(e[2]))/2},di=e=>(e=e%360,e<0&&(e+=360),e),Mn=ci,Dn=e=>Math.sqrt(e[0]*e[0]+e[1]*e[1]),En=e=>Math.sqrt(e[4]*e[4]+e[5]*e[5]),xc={x:12,y:13,z:14,translateX:12,translateY:13,translateZ:14,scaleX:Dn,scaleY:En,scale:e=>(Dn(e)+En(e))/2,rotateX:e=>di(je(Math.atan2(e[6],e[5]))),rotateY:e=>di(je(Math.atan2(-e[2],e[0]))),rotateZ:Mn,rotate:Mn,skewX:e=>je(Math.atan(e[4])),skewY:e=>je(Math.atan(e[1])),skew:e=>(Math.abs(e[1])+Math.abs(e[4]))/2};function hi(e){return e.includes("scale")?1:0}function ui(e,t){if(!e||e==="none")return hi(t);const i=e.match(/^matrix3d\(([-\d.e\s,]+)\)$/u);let s,a;if(i)s=xc,a=i;else{const l=e.match(/^matrix\(([-\d.e\s,]+)\)$/u);s=yc,a=l}if(!a)return hi(t);const r=s[t],o=a[1].split(",").map(wc);return typeof r=="function"?r(o):o[r]}const bc=(e,t)=>{const{transform:i="none"}=getComputedStyle(e);return ui(i,t)};function wc(e){return parseFloat(e.trim())}const Ie=["transformPerspective","x","y","z","translateX","translateY","translateZ","scale","scaleX","scaleY","rotate","rotateX","rotateY","rotateZ","skew","skewX","skewY"],Le=new Set(Ie),Rn=e=>e===Ve||e===_,jc=new Set(["x","y","z"]),_c=Ie.filter(e=>!jc.has(e));function kc(e){const t=[];return _c.forEach(i=>{const s=e.getValue(i);s!==void 0&&(t.push([i,s.get()]),s.set(i.startsWith("scale")?1:0))}),t}const de={width:({x:e},{paddingLeft:t="0",paddingRight:i="0"})=>e.max-e.min-parseFloat(t)-parseFloat(i),height:({y:e},{paddingTop:t="0",paddingBottom:i="0"})=>e.max-e.min-parseFloat(t)-parseFloat(i),top:(e,{top:t})=>parseFloat(t),left:(e,{left:t})=>parseFloat(t),bottom:({y:e},{top:t})=>parseFloat(t)+(e.max-e.min),right:({x:e},{left:t})=>parseFloat(t)+(e.max-e.min),x:(e,{transform:t})=>ui(t,"x"),y:(e,{transform:t})=>ui(t,"y")};de.translateX=de.x;de.translateY=de.y;const _e=new Set;let pi=!1,mi=!1,fi=!1;function Da(){if(mi){const e=Array.from(_e).filter(s=>s.needsMeasurement),t=new Set(e.map(s=>s.element)),i=new Map;t.forEach(s=>{const a=kc(s);a.length&&(i.set(s,a),s.render())}),e.forEach(s=>s.measureInitialState()),t.forEach(s=>{s.render();const a=i.get(s);a&&a.forEach(([r,o])=>{s.getValue(r)?.set(o)})}),e.forEach(s=>s.measureEndState()),e.forEach(s=>{s.suspendedScrollY!==void 0&&window.scrollTo(0,s.suspendedScrollY)})}mi=!1,pi=!1,_e.forEach(e=>e.complete(fi)),_e.clear()}function Ea(){_e.forEach(e=>{e.readKeyframes(),e.needsMeasurement&&(mi=!0)})}function Sc(){fi=!0,Ea(),Da(),fi=!1}class Xi{constructor(t,i,s,a,r,o=!1){this.state="pending",this.isAsync=!1,this.needsMeasurement=!1,this.unresolvedKeyframes=[...t],this.onComplete=i,this.name=s,this.motionValue=a,this.element=r,this.isAsync=o}scheduleResolve(){this.state="scheduled",this.isAsync?(_e.add(this),pi||(pi=!0,M.read(Ea),M.resolveKeyframes(Da))):(this.readKeyframes(),this.complete())}readKeyframes(){const{unresolvedKeyframes:t,name:i,element:s,motionValue:a}=this;if(t[0]===null){const r=a?.get(),o=t[t.length-1];if(r!==void 0)t[0]=r;else if(s&&i){const l=s.readValue(i,o);l!=null&&(t[0]=l)}t[0]===void 0&&(t[0]=o),a&&r===void 0&&a.set(t[0])}vc(t)}setFinalKeyframe(){}measureInitialState(){}renderEndStyles(){}measureEndState(){}complete(t=!1){this.state="complete",this.onComplete(this.unresolvedKeyframes,this.finalKeyframe,t),_e.delete(this)}cancel(){this.state==="scheduled"&&(_e.delete(this),this.state="pending")}resume(){this.state==="pending"&&this.scheduleResolve()}}const Tc=e=>e.startsWith("--");function Pc(e,t,i){Tc(t)?e.style.setProperty(t,i):e.style[t]=i}const Nc=Bi(()=>window.ScrollTimeline!==void 0),Cc={};function Ac(e,t){const i=Bi(e);return()=>Cc[t]??i()}const Ra=Ac(()=>{try{document.createElement("div").animate({opacity:0},{easing:"linear(0, 1)"})}catch{return!1}return!0},"linearEasing"),He=([e,t,i,s])=>`cubic-bezier(${e}, ${t}, ${i}, ${s})`,Vn={linear:"linear",ease:"ease",easeIn:"ease-in",easeOut:"ease-out",easeInOut:"ease-in-out",circIn:He([0,.65,.55,1]),circOut:He([.55,0,1,.45]),backIn:He([.31,.01,.66,-.59]),backOut:He([.33,1.53,.69,.99])};function Va(e,t){if(e)return typeof e=="function"?Ra()?Ca(e,t):"ease-out":ya(e)?He(e):Array.isArray(e)?e.map(i=>Va(i,t)||Vn.easeOut):Vn[e]}function Mc(e,t,i,{delay:s=0,duration:a=300,repeat:r=0,repeatType:o="loop",ease:l="easeOut",times:c}={},d=void 0){const h={[t]:i};c&&(h.offset=c);const u=Va(l,a);Array.isArray(u)&&(h.easing=u);const p={delay:s,duration:a,easing:Array.isArray(u)?"linear":u,fill:"both",iterations:r+1,direction:o==="reverse"?"alternate":"normal"};return d&&(p.pseudoElement=d),e.animate(h,p)}function Ia(e){return typeof e=="function"&&"applyToOptions"in e}function Dc({type:e,...t}){return Ia(e)&&Ra()?e.applyToOptions(t):(t.duration??(t.duration=300),t.ease??(t.ease="easeOut"),t)}class Ec extends Gi{constructor(t){if(super(),this.finishedTime=null,this.isStopped=!1,this.manualStartTime=null,!t)return;const{element:i,name:s,keyframes:a,pseudoElement:r,allowFlatten:o=!1,finalKeyframe:l,onComplete:c}=t;this.isPseudoElement=!!r,this.allowFlatten=o,this.options=t,Li(typeof t.type!="string");const d=Dc(t);this.animation=Mc(i,s,a,d,r),d.autoplay===!1&&this.animation.pause(),this.animation.onfinish=()=>{if(this.finishedTime=this.time,!r){const h=Yi(a,this.options,l,this.speed);this.updateMotionValue?this.updateMotionValue(h):Pc(i,s,h),this.animation.cancel()}c?.(),this.notifyFinished()}}play(){this.isStopped||(this.manualStartTime=null,this.animation.play(),this.state==="finished"&&this.updateFinished())}pause(){this.animation.pause()}complete(){this.animation.finish?.()}cancel(){try{this.animation.cancel()}catch{}}stop(){if(this.isStopped)return;this.isStopped=!0;const{state:t}=this;t==="idle"||t==="finished"||(this.updateMotionValue?this.updateMotionValue():this.commitStyles(),this.isPseudoElement||this.cancel())}commitStyles(){const t=this.options?.element;!this.isPseudoElement&&t?.isConnected&&this.animation.commitStyles?.()}get duration(){const t=this.animation.effect?.getComputedTiming?.().duration||0;return X(Number(t))}get iterationDuration(){const{delay:t=0}=this.options||{};return this.duration+X(t)}get time(){return X(Number(this.animation.currentTime)||0)}set time(t){this.manualStartTime=null,this.finishedTime=null,this.animation.currentTime=ie(t)}get speed(){return this.animation.playbackRate}set speed(t){t<0&&(this.finishedTime=null),this.animation.playbackRate=t}get state(){return this.finishedTime!==null?"finished":this.animation.playState}get startTime(){return this.manualStartTime??Number(this.animation.startTime)}set startTime(t){this.manualStartTime=this.animation.startTime=t}attachTimeline({timeline:t,observe:i}){return this.allowFlatten&&this.animation.effect?.updateTiming({easing:"linear"}),this.animation.onfinish=null,t&&Nc()?(this.animation.timeline=t,Z):i(this)}}const La={anticipate:ma,backInOut:pa,circInOut:ga};function Rc(e){return e in La}function Vc(e){typeof e.ease=="string"&&Rc(e.ease)&&(e.ease=La[e.ease])}const zt=10;class Ic extends Ec{constructor(t){Vc(t),Ma(t),super(t),t.startTime!==void 0&&(this.startTime=t.startTime),this.options=t}updateMotionValue(t){const{motionValue:i,onUpdate:s,onComplete:a,element:r,...o}=this.options;if(!i)return;if(t!==void 0){i.set(t);return}const l=new Ki({...o,autoplay:!1}),c=Math.max(zt,U.now()-this.startTime),d=se(0,zt,c-zt);i.setWithVelocity(l.sample(Math.max(0,c-d)).value,l.sample(c).value,d),l.stop()}}const In=(e,t)=>t==="zIndex"?!1:!!(typeof e=="number"||Array.isArray(e)||typeof e=="string"&&(ue.test(e)||e==="0")&&!e.startsWith("url("));function Lc(e){const t=e[0];if(e.length===1)return!0;for(let i=0;i<e.length;i++)if(e[i]!==t)return!0}function Bc(e,t,i,s){const a=e[0];if(a===null)return!1;if(t==="display"||t==="visibility")return!0;const r=e[e.length-1],o=In(a,t),l=In(r,t);return!o||!l?!1:Lc(e)||(i==="spring"||Ia(i))&&s}function gi(e){e.duration=0,e.type="keyframes"}const Oc=new Set(["opacity","clipPath","filter","transform"]),zc=Bi(()=>Object.hasOwnProperty.call(Element.prototype,"animate"));function Fc(e){const{motionValue:t,name:i,repeatDelay:s,repeatType:a,damping:r,type:o}=e;if(!(t?.owner?.current instanceof HTMLElement))return!1;const{onUpdate:c,transformTemplate:d}=t.owner.getProps();return zc()&&i&&Oc.has(i)&&(i!=="transform"||!d)&&!c&&!s&&a!=="mirror"&&r!==0&&o!=="inertia"}const Hc=40;class Wc extends Gi{constructor({autoplay:t=!0,delay:i=0,type:s="keyframes",repeat:a=0,repeatDelay:r=0,repeatType:o="loop",keyframes:l,name:c,motionValue:d,element:h,...u}){super(),this.stop=()=>{this._animation&&(this._animation.stop(),this.stopTimeline?.()),this.keyframeResolver?.cancel()},this.createdAt=U.now();const p={autoplay:t,delay:i,type:s,repeat:a,repeatDelay:r,repeatType:o,name:c,motionValue:d,element:h,...u},m=h?.KeyframeResolver||Xi;this.keyframeResolver=new m(l,(g,x,y)=>this.onKeyframesResolved(g,x,p,!y),c,d,h),this.keyframeResolver?.scheduleResolve()}onKeyframesResolved(t,i,s,a){this.keyframeResolver=void 0;const{name:r,type:o,velocity:l,delay:c,isHandoff:d,onUpdate:h}=s;this.resolvedAt=U.now(),Bc(t,r,o,l)||((ae.instantAnimations||!c)&&h?.(Yi(t,s,i)),t[0]=t[t.length-1],gi(s),s.repeat=0);const p={startTime:a?this.resolvedAt?this.resolvedAt-this.createdAt>Hc?this.resolvedAt:this.createdAt:this.createdAt:void 0,finalKeyframe:i,...s,keyframes:t},m=!d&&Fc(p),g=p.motionValue?.owner?.current,x=m?new Ic({...p,element:g}):new Ki(p);x.finished.then(()=>{this.notifyFinished()}).catch(Z),this.pendingTimeline&&(this.stopTimeline=x.attachTimeline(this.pendingTimeline),this.pendingTimeline=void 0),this._animation=x}get finished(){return this._animation?this.animation.finished:this._finished}then(t,i){return this.finished.finally(t).then(()=>{})}get animation(){return this._animation||(this.keyframeResolver?.resume(),Sc()),this._animation}get duration(){return this.animation.duration}get iterationDuration(){return this.animation.iterationDuration}get time(){return this.animation.time}set time(t){this.animation.time=t}get speed(){return this.animation.speed}get state(){return this.animation.state}set speed(t){this.animation.speed=t}get startTime(){return this.animation.startTime}attachTimeline(t){return this._animation?this.stopTimeline=this.animation.attachTimeline(t):this.pendingTimeline=t,()=>this.stop()}play(){this.animation.play()}pause(){this.animation.pause()}complete(){this.animation.complete()}cancel(){this._animation&&this.animation.cancel(),this.keyframeResolver?.cancel()}}function Ba(e,t,i,s=0,a=1){const r=Array.from(e).sort((d,h)=>d.sortNodePosition(h)).indexOf(t),o=e.size,l=(o-1)*s;return typeof i=="function"?i(r,o):a===1?r*s:l-r*s}const qc=/^var\(--(?:([\w-]+)|([\w-]+), ?([a-zA-Z\d ()%#.,-]+))\)/u;function Uc(e){const t=qc.exec(e);if(!t)return[,];const[,i,s,a]=t;return[`--${i??s}`,a]}function Oa(e,t,i=1){const[s,a]=Uc(e);if(!s)return;const r=window.getComputedStyle(t).getPropertyValue(s);if(r){const o=r.trim();return aa(o)?parseFloat(o):o}return Hi(a)?Oa(a,t,i+1):a}const $c={type:"spring",stiffness:500,damping:25,restSpeed:10},Yc=e=>({type:"spring",stiffness:550,damping:e===0?2*Math.sqrt(550):30,restSpeed:10}),Gc={type:"keyframes",duration:.8},Kc={type:"keyframes",ease:[.25,.1,.35,1],duration:.3},Xc=(e,{keyframes:t})=>t.length>2?Gc:Le.has(e)?e.startsWith("scale")?Yc(t[1]):$c:Kc,Zc=e=>e!==null;function Jc(e,{repeat:t,repeatType:i="loop"},s){const a=e.filter(Zc),r=t&&i!=="loop"&&t%2===1?0:a.length-1;return a[r]}function za(e,t){if(e?.inherit&&t){const{inherit:i,...s}=e;return{...t,...s}}return e}function Zi(e,t){const i=e?.[t]??e?.default??e;return i!==e?za(i,e):i}function Qc({when:e,delay:t,delayChildren:i,staggerChildren:s,staggerDirection:a,repeat:r,repeatType:o,repeatDelay:l,from:c,elapsed:d,...h}){return!!Object.keys(h).length}const Ji=(e,t,i,s={},a,r)=>o=>{const l=Zi(s,e)||{},c=l.delay||s.delay||0;let{elapsed:d=0}=s;d=d-ie(c);const h={keyframes:Array.isArray(i)?i:[null,i],ease:"easeOut",velocity:t.getVelocity(),...l,delay:-d,onUpdate:p=>{t.set(p),l.onUpdate&&l.onUpdate(p)},onComplete:()=>{o(),l.onComplete&&l.onComplete()},name:e,motionValue:t,element:r?void 0:a};Qc(l)||Object.assign(h,Xc(e,h)),h.duration&&(h.duration=ie(h.duration)),h.repeatDelay&&(h.repeatDelay=ie(h.repeatDelay)),h.from!==void 0&&(h.keyframes[0]=h.from);let u=!1;if((h.type===!1||h.duration===0&&!h.repeatDelay)&&(gi(h),h.delay===0&&(u=!0)),(ae.instantAnimations||ae.skipAnimations||a?.shouldSkipAnimations)&&(u=!0,gi(h),h.delay=0),h.allowFlatten=!l.type&&!l.ease,u&&!r&&t.get()!==void 0){const p=Jc(h.keyframes,l);if(p!==void 0){M.update(()=>{h.onUpdate(p),h.onComplete()});return}}return l.isSync?new Ki(h):new Wc(h)};function Ln(e){const t=[{},{}];return e?.values.forEach((i,s)=>{t[0][s]=i.get(),t[1][s]=i.getVelocity()}),t}function Qi(e,t,i,s){if(typeof t=="function"){const[a,r]=Ln(s);t=t(i!==void 0?i:e.custom,a,r)}if(typeof t=="string"&&(t=e.variants&&e.variants[t]),typeof t=="function"){const[a,r]=Ln(s);t=t(i!==void 0?i:e.custom,a,r)}return t}function Ee(e,t,i){const s=e.getProps();return Qi(s,t,i!==void 0?i:s.custom,e)}const Fa=new Set(["width","height","top","left","right","bottom",...Ie]),Bn=30,ed=e=>!isNaN(parseFloat(e));class td{constructor(t,i={}){this.canTrackVelocity=null,this.events={},this.updateAndNotify=s=>{const a=U.now();if(this.updatedAt!==a&&this.setPrevFrameValue(),this.prev=this.current,this.setCurrent(s),this.current!==this.prev&&(this.events.change?.notify(this.current),this.dependents))for(const r of this.dependents)r.dirty()},this.hasAnimated=!1,this.setCurrent(t),this.owner=i.owner}setCurrent(t){this.current=t,this.updatedAt=U.now(),this.canTrackVelocity===null&&t!==void 0&&(this.canTrackVelocity=ed(this.current))}setPrevFrameValue(t=this.current){this.prevFrameValue=t,this.prevUpdatedAt=this.updatedAt}onChange(t){return this.on("change",t)}on(t,i){this.events[t]||(this.events[t]=new Oi);const s=this.events[t].add(i);return t==="change"?()=>{s(),M.read(()=>{this.events.change.getSize()||this.stop()})}:s}clearListeners(){for(const t in this.events)this.events[t].clear()}attach(t,i){this.passiveEffect=t,this.stopPassiveEffect=i}set(t){this.passiveEffect?this.passiveEffect(t,this.updateAndNotify):this.updateAndNotify(t)}setWithVelocity(t,i,s){this.set(i),this.prev=void 0,this.prevFrameValue=t,this.prevUpdatedAt=this.updatedAt-s}jump(t,i=!0){this.updateAndNotify(t),this.prev=t,this.prevUpdatedAt=this.prevFrameValue=void 0,i&&this.stop(),this.stopPassiveEffect&&this.stopPassiveEffect()}dirty(){this.events.change?.notify(this.current)}addDependent(t){this.dependents||(this.dependents=new Set),this.dependents.add(t)}removeDependent(t){this.dependents&&this.dependents.delete(t)}get(){return this.current}getPrevious(){return this.prev}getVelocity(){const t=U.now();if(!this.canTrackVelocity||this.prevFrameValue===void 0||t-this.updatedAt>Bn)return 0;const i=Math.min(this.updatedAt-this.prevUpdatedAt,Bn);return la(parseFloat(this.current)-parseFloat(this.prevFrameValue),i)}start(t){return this.stop(),new Promise(i=>{this.hasAnimated=!0,this.animation=t(i),this.events.animationStart&&this.events.animationStart.notify()}).then(()=>{this.events.animationComplete&&this.events.animationComplete.notify(),this.clearAnimation()})}stop(){this.animation&&(this.animation.stop(),this.events.animationCancel&&this.events.animationCancel.notify()),this.clearAnimation()}isAnimating(){return!!this.animation}clearAnimation(){delete this.animation}destroy(){this.dependents?.clear(),this.events.destroy?.notify(),this.clearListeners(),this.stop(),this.stopPassiveEffect&&this.stopPassiveEffect()}}function Re(e,t){return new td(e,t)}const vi=e=>Array.isArray(e);function id(e,t,i){e.hasValue(t)?e.getValue(t).set(i):e.addValue(t,Re(i))}function nd(e){return vi(e)?e[e.length-1]||0:e}function sd(e,t){const i=Ee(e,t);let{transitionEnd:s={},transition:a={},...r}=i||{};r={...r,...s};for(const o in r){const l=nd(r[o]);id(e,o,l)}}const q=e=>!!(e&&e.getVelocity);function ad(e){return!!(q(e)&&e.add)}function yi(e,t){const i=e.getValue("willChange");if(ad(i))return i.add(t);if(!i&&ae.WillChange){const s=new ae.WillChange("auto");e.addValue("willChange",s),s.add(t)}}function en(e){return e.replace(/([A-Z])/g,t=>`-${t.toLowerCase()}`)}const od="framerAppearId",Ha="data-"+en(od);function Wa(e){return e.props[Ha]}function rd({protectedKeys:e,needsAnimating:t},i){const s=e.hasOwnProperty(i)&&t[i]!==!0;return t[i]=!1,s}function qa(e,t,{delay:i=0,transitionOverride:s,type:a}={}){let{transition:r,transitionEnd:o,...l}=t;const c=e.getDefaultTransition();r=r?za(r,c):c;const d=r?.reduceMotion;s&&(r=s);const h=[],u=a&&e.animationState&&e.animationState.getState()[a];for(const p in l){const m=e.getValue(p,e.latestValues[p]??null),g=l[p];if(g===void 0||u&&rd(u,p))continue;const x={delay:i,...Zi(r||{},p)},y=m.get();if(y!==void 0&&!m.isAnimating&&!Array.isArray(g)&&g===y&&!x.velocity)continue;let v=!1;if(window.MotionHandoffAnimation){const j=Wa(e);if(j){const k=window.MotionHandoffAnimation(j,p,M);k!==null&&(x.startTime=k,v=!0)}}yi(e,p);const w=d??e.shouldReduceMotion;m.start(Ji(p,m,g,w&&Fa.has(p)?{type:!1}:x,e,v));const b=m.animation;b&&h.push(b)}if(o){const p=()=>M.update(()=>{o&&sd(e,o)});h.length?Promise.all(h).then(p):p()}return h}function xi(e,t,i={}){const s=Ee(e,t,i.type==="exit"?e.presenceContext?.custom:void 0);let{transition:a=e.getDefaultTransition()||{}}=s||{};i.transitionOverride&&(a=i.transitionOverride);const r=s?()=>Promise.all(qa(e,s,i)):()=>Promise.resolve(),o=e.variantChildren&&e.variantChildren.size?(c=0)=>{const{delayChildren:d=0,staggerChildren:h,staggerDirection:u}=a;return ld(e,t,c,d,h,u,i)}:()=>Promise.resolve(),{when:l}=a;if(l){const[c,d]=l==="beforeChildren"?[r,o]:[o,r];return c().then(()=>d())}else return Promise.all([r(),o(i.delay)])}function ld(e,t,i=0,s=0,a=0,r=1,o){const l=[];for(const c of e.variantChildren)c.notify("AnimationStart",t),l.push(xi(c,t,{...o,delay:i+(typeof s=="function"?0:s)+Ba(e.variantChildren,c,s,a,r)}).then(()=>c.notify("AnimationComplete",t)));return Promise.all(l)}function cd(e,t,i={}){e.notify("AnimationStart",t);let s;if(Array.isArray(t)){const a=t.map(r=>xi(e,r,i));s=Promise.all(a)}else if(typeof t=="string")s=xi(e,t,i);else{const a=typeof t=="function"?Ee(e,t,i.custom):t;s=Promise.all(qa(e,a,i))}return s.then(()=>{e.notify("AnimationComplete",t)})}const dd={test:e=>e==="auto",parse:e=>e},Ua=e=>t=>t.test(e),$a=[Ve,_,ne,ce,Ll,Il,dd],On=e=>$a.find(Ua(e));function hd(e){return typeof e=="number"?e===0:e!==null?e==="none"||e==="0"||ra(e):!0}const ud=new Set(["brightness","contrast","saturate","opacity"]);function pd(e){const[t,i]=e.slice(0,-1).split("(");if(t==="drop-shadow")return e;const[s]=i.match(Wi)||[];if(!s)return e;const a=i.replace(s,"");let r=ud.has(t)?1:0;return s!==i&&(r*=100),t+"("+r+a+")"}const md=/\b([a-z-]*)\(.*?\)/gu,bi={...ue,getAnimatableNone:e=>{const t=e.match(md);return t?t.map(pd).join(" "):e}},zn={...Ve,transform:Math.round},fd={rotate:ce,rotateX:ce,rotateY:ce,rotateZ:ce,scale:rt,scaleX:rt,scaleY:rt,scaleZ:rt,skew:ce,skewX:ce,skewY:ce,distance:_,translateX:_,translateY:_,translateZ:_,x:_,y:_,z:_,perspective:_,transformPerspective:_,opacity:Ke,originX:Tn,originY:Tn,originZ:_},tn={borderWidth:_,borderTopWidth:_,borderRightWidth:_,borderBottomWidth:_,borderLeftWidth:_,borderRadius:_,borderTopLeftRadius:_,borderTopRightRadius:_,borderBottomRightRadius:_,borderBottomLeftRadius:_,width:_,maxWidth:_,height:_,maxHeight:_,top:_,right:_,bottom:_,left:_,inset:_,insetBlock:_,insetBlockStart:_,insetBlockEnd:_,insetInline:_,insetInlineStart:_,insetInlineEnd:_,padding:_,paddingTop:_,paddingRight:_,paddingBottom:_,paddingLeft:_,paddingBlock:_,paddingBlockStart:_,paddingBlockEnd:_,paddingInline:_,paddingInlineStart:_,paddingInlineEnd:_,margin:_,marginTop:_,marginRight:_,marginBottom:_,marginLeft:_,marginBlock:_,marginBlockStart:_,marginBlockEnd:_,marginInline:_,marginInlineStart:_,marginInlineEnd:_,fontSize:_,backgroundPositionX:_,backgroundPositionY:_,...fd,zIndex:zn,fillOpacity:Ke,strokeOpacity:Ke,numOctaves:zn},gd={...tn,color:B,backgroundColor:B,outlineColor:B,fill:B,stroke:B,borderColor:B,borderTopColor:B,borderRightColor:B,borderBottomColor:B,borderLeftColor:B,filter:bi,WebkitFilter:bi},Ya=e=>gd[e];function Ga(e,t){let i=Ya(e);return i!==bi&&(i=ue),i.getAnimatableNone?i.getAnimatableNone(t):void 0}const vd=new Set(["auto","none","0"]);function yd(e,t,i){let s=0,a;for(;s<e.length&&!a;){const r=e[s];typeof r=="string"&&!vd.has(r)&&Xe(r).values.length&&(a=e[s]),s++}if(a&&i)for(const r of t)e[r]=Ga(i,a)}class xd extends Xi{constructor(t,i,s,a,r){super(t,i,s,a,r,!0)}readKeyframes(){const{unresolvedKeyframes:t,element:i,name:s}=this;if(!i||!i.current)return;super.readKeyframes();for(let h=0;h<t.length;h++){let u=t[h];if(typeof u=="string"&&(u=u.trim(),Hi(u))){const p=Oa(u,i.current);p!==void 0&&(t[h]=p),h===t.length-1&&(this.finalKeyframe=u)}}if(this.resolveNoneKeyframes(),!Fa.has(s)||t.length!==2)return;const[a,r]=t,o=On(a),l=On(r),c=Sn(a),d=Sn(r);if(c!==d&&de[s]){this.needsMeasurement=!0;return}if(o!==l)if(Rn(o)&&Rn(l))for(let h=0;h<t.length;h++){const u=t[h];typeof u=="string"&&(t[h]=parseFloat(u))}else de[s]&&(this.needsMeasurement=!0)}resolveNoneKeyframes(){const{unresolvedKeyframes:t,name:i}=this,s=[];for(let a=0;a<t.length;a++)(t[a]===null||hd(t[a]))&&s.push(a);s.length&&yd(t,s,i)}measureInitialState(){const{element:t,unresolvedKeyframes:i,name:s}=this;if(!t||!t.current)return;s==="height"&&(this.suspendedScrollY=window.pageYOffset),this.measuredOrigin=de[s](t.measureViewportBox(),window.getComputedStyle(t.current)),i[0]=this.measuredOrigin;const a=i[i.length-1];a!==void 0&&t.getValue(s,a).jump(a,!1)}measureEndState(){const{element:t,name:i,unresolvedKeyframes:s}=this;if(!t||!t.current)return;const a=t.getValue(i);a&&a.jump(this.measuredOrigin,!1);const r=s.length-1,o=s[r];s[r]=de[i](t.measureViewportBox(),window.getComputedStyle(t.current)),o!==null&&this.finalKeyframe===void 0&&(this.finalKeyframe=o),this.removedTransforms?.length&&this.removedTransforms.forEach(([l,c])=>{t.getValue(l).set(c)}),this.resolveNoneKeyframes()}}function Ka(e,t,i){if(e==null)return[];if(e instanceof EventTarget)return[e];if(typeof e=="string"){let s=document;const a=i?.[e]??s.querySelectorAll(e);return a?Array.from(a):[]}return Array.from(e).filter(s=>s!=null)}const Xa=(e,t)=>t&&typeof e=="number"?t.transform(e):e;function bd(e){return oa(e)&&"offsetHeight"in e}const{schedule:nn}=xa(queueMicrotask,!1),Q={x:!1,y:!1};function Za(){return Q.x||Q.y}function wd(e){return e==="x"||e==="y"?Q[e]?null:(Q[e]=!0,()=>{Q[e]=!1}):Q.x||Q.y?null:(Q.x=Q.y=!0,()=>{Q.x=Q.y=!1})}function Ja(e,t){const i=Ka(e),s=new AbortController,a={passive:!0,...t,signal:s.signal};return[i,a,()=>s.abort()]}function jd(e){return!(e.pointerType==="touch"||Za())}function _d(e,t,i={}){const[s,a,r]=Ja(e,i);return s.forEach(o=>{let l=!1,c=!1,d;const h=()=>{o.removeEventListener("pointerleave",g)},u=y=>{d&&(d(y),d=void 0),h()},p=y=>{l=!1,window.removeEventListener("pointerup",p),window.removeEventListener("pointercancel",p),c&&(c=!1,u(y))},m=()=>{l=!0,window.addEventListener("pointerup",p,a),window.addEventListener("pointercancel",p,a)},g=y=>{if(y.pointerType!=="touch"){if(l){c=!0;return}u(y)}},x=y=>{if(!jd(y))return;c=!1;const v=t(o,y);typeof v=="function"&&(d=v,o.addEventListener("pointerleave",g,a))};o.addEventListener("pointerenter",x,a),o.addEventListener("pointerdown",m,a)}),r}const Qa=(e,t)=>t?e===t?!0:Qa(e,t.parentElement):!1,sn=e=>e.pointerType==="mouse"?typeof e.button!="number"||e.button<=0:e.isPrimary!==!1,kd=new Set(["BUTTON","INPUT","SELECT","TEXTAREA","A"]);function Sd(e){return kd.has(e.tagName)||e.isContentEditable===!0}const Td=new Set(["INPUT","SELECT","TEXTAREA"]);function Pd(e){return Td.has(e.tagName)||e.isContentEditable===!0}const ht=new WeakSet;function Fn(e){return t=>{t.key==="Enter"&&e(t)}}function Ft(e,t){e.dispatchEvent(new PointerEvent("pointer"+t,{isPrimary:!0,bubbles:!0}))}const Nd=(e,t)=>{const i=e.currentTarget;if(!i)return;const s=Fn(()=>{if(ht.has(i))return;Ft(i,"down");const a=Fn(()=>{Ft(i,"up")}),r=()=>Ft(i,"cancel");i.addEventListener("keyup",a,t),i.addEventListener("blur",r,t)});i.addEventListener("keydown",s,t),i.addEventListener("blur",()=>i.removeEventListener("keydown",s),t)};function Hn(e){return sn(e)&&!Za()}const Wn=new WeakSet;function Cd(e,t,i={}){const[s,a,r]=Ja(e,i),o=l=>{const c=l.currentTarget;if(!Hn(l)||Wn.has(l))return;ht.add(c),i.stopPropagation&&Wn.add(l);const d=t(c,l),h=(m,g)=>{window.removeEventListener("pointerup",u),window.removeEventListener("pointercancel",p),ht.has(c)&&ht.delete(c),Hn(m)&&typeof d=="function"&&d(m,{success:g})},u=m=>{h(m,c===window||c===document||i.useGlobalTarget||Qa(c,m.target))},p=m=>{h(m,!1)};window.addEventListener("pointerup",u,a),window.addEventListener("pointercancel",p,a)};return s.forEach(l=>{(i.useGlobalTarget?window:l).addEventListener("pointerdown",o,a),bd(l)&&(l.addEventListener("focus",d=>Nd(d,a)),!Sd(l)&&!l.hasAttribute("tabindex")&&(l.tabIndex=0))}),r}function an(e){return oa(e)&&"ownerSVGElement"in e}const ut=new WeakMap;let pt;const eo=(e,t,i)=>(s,a)=>a&&a[0]?a[0][e+"Size"]:an(s)&&"getBBox"in s?s.getBBox()[t]:s[i],Ad=eo("inline","width","offsetWidth"),Md=eo("block","height","offsetHeight");function Dd({target:e,borderBoxSize:t}){ut.get(e)?.forEach(i=>{i(e,{get width(){return Ad(e,t)},get height(){return Md(e,t)}})})}function Ed(e){e.forEach(Dd)}function Rd(){typeof ResizeObserver>"u"||(pt=new ResizeObserver(Ed))}function Vd(e,t){pt||Rd();const i=Ka(e);return i.forEach(s=>{let a=ut.get(s);a||(a=new Set,ut.set(s,a)),a.add(t),pt?.observe(s)}),()=>{i.forEach(s=>{const a=ut.get(s);a?.delete(t),a?.size||pt?.unobserve(s)})}}const mt=new Set;let Ce;function Id(){Ce=()=>{const e={get width(){return window.innerWidth},get height(){return window.innerHeight}};mt.forEach(t=>t(e))},window.addEventListener("resize",Ce)}function Ld(e){return mt.add(e),Ce||Id(),()=>{mt.delete(e),!mt.size&&typeof Ce=="function"&&(window.removeEventListener("resize",Ce),Ce=void 0)}}function qn(e,t){return typeof e=="function"?Ld(e):Vd(e,t)}function Bd(e){return an(e)&&e.tagName==="svg"}const Od=[...$a,B,ue],zd=e=>Od.find(Ua(e)),Un=()=>({translate:0,scale:1,origin:0,originPoint:0}),Ae=()=>({x:Un(),y:Un()}),$n=()=>({min:0,max:0}),O=()=>({x:$n(),y:$n()}),wi={current:null},to={current:!1},Fd=typeof window<"u";function Hd(){if(to.current=!0,!!Fd)if(window.matchMedia){const e=window.matchMedia("(prefers-reduced-motion)"),t=()=>wi.current=e.matches;e.addEventListener("change",t),t()}else wi.current=!1}const Wd=new WeakMap;function Mt(e){return e!==null&&typeof e=="object"&&typeof e.start=="function"}function Ze(e){return typeof e=="string"||Array.isArray(e)}const on=["animate","whileInView","whileFocus","whileHover","whileTap","whileDrag","exit"],rn=["initial",...on];function Dt(e){return Mt(e.animate)||rn.some(t=>Ze(e[t]))}function io(e){return!!(Dt(e)||e.variants)}function qd(e,t,i){for(const s in t){const a=t[s],r=i[s];if(q(a))e.addValue(s,a);else if(q(r))e.addValue(s,Re(a,{owner:e}));else if(r!==a)if(e.hasValue(s)){const o=e.getValue(s);o.liveStyle===!0?o.jump(a):o.hasAnimated||o.set(a)}else{const o=e.getStaticValue(s);e.addValue(s,Re(o!==void 0?o:a,{owner:e}))}}for(const s in i)t[s]===void 0&&e.removeValue(s);return t}const Yn=["AnimationStart","AnimationComplete","Update","BeforeLayoutMeasure","LayoutMeasure","LayoutAnimationStart","LayoutAnimationComplete"];let St={};function no(e){St=e}function Ud(){return St}class $d{scrapeMotionValuesFromProps(t,i,s){return{}}constructor({parent:t,props:i,presenceContext:s,reducedMotionConfig:a,skipAnimations:r,blockInitialAnimation:o,visualState:l},c={}){this.current=null,this.children=new Set,this.isVariantNode=!1,this.isControllingVariants=!1,this.shouldReduceMotion=null,this.shouldSkipAnimations=!1,this.values=new Map,this.KeyframeResolver=Xi,this.features={},this.valueSubscriptions=new Map,this.prevMotionValues={},this.hasBeenMounted=!1,this.events={},this.propEventSubscriptions={},this.notifyUpdate=()=>this.notify("Update",this.latestValues),this.render=()=>{this.current&&(this.triggerBuild(),this.renderInstance(this.current,this.renderState,this.props.style,this.projection))},this.renderScheduledAt=0,this.scheduleRender=()=>{const m=U.now();this.renderScheduledAt<m&&(this.renderScheduledAt=m,M.render(this.render,!1,!0))};const{latestValues:d,renderState:h}=l;this.latestValues=d,this.baseTarget={...d},this.initialValues=i.initial?{...d}:{},this.renderState=h,this.parent=t,this.props=i,this.presenceContext=s,this.depth=t?t.depth+1:0,this.reducedMotionConfig=a,this.skipAnimationsConfig=r,this.options=c,this.blockInitialAnimation=!!o,this.isControllingVariants=Dt(i),this.isVariantNode=io(i),this.isVariantNode&&(this.variantChildren=new Set),this.manuallyAnimateOnMount=!!(t&&t.current);const{willChange:u,...p}=this.scrapeMotionValuesFromProps(i,{},this);for(const m in p){const g=p[m];d[m]!==void 0&&q(g)&&g.set(d[m])}}mount(t){if(this.hasBeenMounted)for(const i in this.initialValues)this.values.get(i)?.jump(this.initialValues[i]),this.latestValues[i]=this.initialValues[i];this.current=t,Wd.set(t,this),this.projection&&!this.projection.instance&&this.projection.mount(t),this.parent&&this.isVariantNode&&!this.isControllingVariants&&(this.removeFromVariantTree=this.parent.addVariantChild(this)),this.values.forEach((i,s)=>this.bindToMotionValue(s,i)),this.reducedMotionConfig==="never"?this.shouldReduceMotion=!1:this.reducedMotionConfig==="always"?this.shouldReduceMotion=!0:(to.current||Hd(),this.shouldReduceMotion=wi.current),this.shouldSkipAnimations=this.skipAnimationsConfig??!1,this.parent?.addChild(this),this.update(this.props,this.presenceContext),this.hasBeenMounted=!0}unmount(){this.projection&&this.projection.unmount(),he(this.notifyUpdate),he(this.render),this.valueSubscriptions.forEach(t=>t()),this.valueSubscriptions.clear(),this.removeFromVariantTree&&this.removeFromVariantTree(),this.parent?.removeChild(this);for(const t in this.events)this.events[t].clear();for(const t in this.features){const i=this.features[t];i&&(i.unmount(),i.isMounted=!1)}this.current=null}addChild(t){this.children.add(t),this.enteringChildren??(this.enteringChildren=new Set),this.enteringChildren.add(t)}removeChild(t){this.children.delete(t),this.enteringChildren&&this.enteringChildren.delete(t)}bindToMotionValue(t,i){this.valueSubscriptions.has(t)&&this.valueSubscriptions.get(t)();const s=Le.has(t);s&&this.onBindTransform&&this.onBindTransform();const a=i.on("change",o=>{this.latestValues[t]=o,this.props.onUpdate&&M.preRender(this.notifyUpdate),s&&this.projection&&(this.projection.isTransformDirty=!0),this.scheduleRender()});let r;typeof window<"u"&&window.MotionCheckAppearSync&&(r=window.MotionCheckAppearSync(this,t,i)),this.valueSubscriptions.set(t,()=>{a(),r&&r(),i.owner&&i.stop()})}sortNodePosition(t){return!this.current||!this.sortInstanceNodePosition||this.type!==t.type?0:this.sortInstanceNodePosition(this.current,t.current)}updateFeatures(){let t="animation";for(t in St){const i=St[t];if(!i)continue;const{isEnabled:s,Feature:a}=i;if(!this.features[t]&&a&&s(this.props)&&(this.features[t]=new a(this)),this.features[t]){const r=this.features[t];r.isMounted?r.update():(r.mount(),r.isMounted=!0)}}}triggerBuild(){this.build(this.renderState,this.latestValues,this.props)}measureViewportBox(){return this.current?this.measureInstanceViewportBox(this.current,this.props):O()}getStaticValue(t){return this.latestValues[t]}setStaticValue(t,i){this.latestValues[t]=i}update(t,i){(t.transformTemplate||this.props.transformTemplate)&&this.scheduleRender(),this.prevProps=this.props,this.props=t,this.prevPresenceContext=this.presenceContext,this.presenceContext=i;for(let s=0;s<Yn.length;s++){const a=Yn[s];this.propEventSubscriptions[a]&&(this.propEventSubscriptions[a](),delete this.propEventSubscriptions[a]);const r="on"+a,o=t[r];o&&(this.propEventSubscriptions[a]=this.on(a,o))}this.prevMotionValues=qd(this,this.scrapeMotionValuesFromProps(t,this.prevProps||{},this),this.prevMotionValues),this.handleChildMotionValue&&this.handleChildMotionValue()}getProps(){return this.props}getVariant(t){return this.props.variants?this.props.variants[t]:void 0}getDefaultTransition(){return this.props.transition}getTransformPagePoint(){return this.props.transformPagePoint}getClosestVariantNode(){return this.isVariantNode?this:this.parent?this.parent.getClosestVariantNode():void 0}addVariantChild(t){const i=this.getClosestVariantNode();if(i)return i.variantChildren&&i.variantChildren.add(t),()=>i.variantChildren.delete(t)}addValue(t,i){const s=this.values.get(t);i!==s&&(s&&this.removeValue(t),this.bindToMotionValue(t,i),this.values.set(t,i),this.latestValues[t]=i.get())}removeValue(t){this.values.delete(t);const i=this.valueSubscriptions.get(t);i&&(i(),this.valueSubscriptions.delete(t)),delete this.latestValues[t],this.removeValueFromRenderState(t,this.renderState)}hasValue(t){return this.values.has(t)}getValue(t,i){if(this.props.values&&this.props.values[t])return this.props.values[t];let s=this.values.get(t);return s===void 0&&i!==void 0&&(s=Re(i===null?void 0:i,{owner:this}),this.addValue(t,s)),s}readValue(t,i){let s=this.latestValues[t]!==void 0||!this.current?this.latestValues[t]:this.getBaseTargetFromProps(this.props,t)??this.readValueFromInstance(this.current,t,this.options);return s!=null&&(typeof s=="string"&&(aa(s)||ra(s))?s=parseFloat(s):!zd(s)&&ue.test(i)&&(s=Ga(t,i)),this.setBaseTarget(t,q(s)?s.get():s)),q(s)?s.get():s}setBaseTarget(t,i){this.baseTarget[t]=i}getBaseTarget(t){const{initial:i}=this.props;let s;if(typeof i=="string"||typeof i=="object"){const r=Qi(this.props,i,this.presenceContext?.custom);r&&(s=r[t])}if(i&&s!==void 0)return s;const a=this.getBaseTargetFromProps(this.props,t);return a!==void 0&&!q(a)?a:this.initialValues[t]!==void 0&&s===void 0?void 0:this.baseTarget[t]}on(t,i){return this.events[t]||(this.events[t]=new Oi),this.events[t].add(i)}notify(t,...i){this.events[t]&&this.events[t].notify(...i)}scheduleRenderMicrotask(){nn.render(this.render)}}class so extends $d{constructor(){super(...arguments),this.KeyframeResolver=xd}sortInstanceNodePosition(t,i){return t.compareDocumentPosition(i)&2?1:-1}getBaseTargetFromProps(t,i){const s=t.style;return s?s[i]:void 0}removeValueFromRenderState(t,{vars:i,style:s}){delete i[t],delete s[t]}handleChildMotionValue(){this.childSubscription&&(this.childSubscription(),delete this.childSubscription);const{children:t}=this.props;q(t)&&(this.childSubscription=t.on("change",i=>{this.current&&(this.current.textContent=`${i}`)}))}}class me{constructor(t){this.isMounted=!1,this.node=t}update(){}}function ao({top:e,left:t,right:i,bottom:s}){return{x:{min:t,max:i},y:{min:e,max:s}}}function Yd({x:e,y:t}){return{top:t.min,right:e.max,bottom:t.max,left:e.min}}function Gd(e,t){if(!t)return e;const i=t({x:e.left,y:e.top}),s=t({x:e.right,y:e.bottom});return{top:i.y,left:i.x,bottom:s.y,right:s.x}}function Ht(e){return e===void 0||e===1}function ji({scale:e,scaleX:t,scaleY:i}){return!Ht(e)||!Ht(t)||!Ht(i)}function xe(e){return ji(e)||oo(e)||e.z||e.rotate||e.rotateX||e.rotateY||e.skewX||e.skewY}function oo(e){return Gn(e.x)||Gn(e.y)}function Gn(e){return e&&e!=="0%"}function Tt(e,t,i){const s=e-i,a=t*s;return i+a}function Kn(e,t,i,s,a){return a!==void 0&&(e=Tt(e,a,s)),Tt(e,i,s)+t}function _i(e,t=0,i=1,s,a){e.min=Kn(e.min,t,i,s,a),e.max=Kn(e.max,t,i,s,a)}function ro(e,{x:t,y:i}){_i(e.x,t.translate,t.scale,t.originPoint),_i(e.y,i.translate,i.scale,i.originPoint)}const Xn=.999999999999,Zn=1.0000000000001;function Kd(e,t,i,s=!1){const a=i.length;if(!a)return;t.x=t.y=1;let r,o;for(let l=0;l<a;l++){r=i[l],o=r.projectionDelta;const{visualElement:c}=r.options;c&&c.props.style&&c.props.style.display==="contents"||(s&&r.options.layoutScroll&&r.scroll&&r!==r.root&&De(e,{x:-r.scroll.offset.x,y:-r.scroll.offset.y}),o&&(t.x*=o.x.scale,t.y*=o.y.scale,ro(e,o)),s&&xe(r.latestValues)&&De(e,r.latestValues))}t.x<Zn&&t.x>Xn&&(t.x=1),t.y<Zn&&t.y>Xn&&(t.y=1)}function Me(e,t){e.min=e.min+t,e.max=e.max+t}function Jn(e,t,i,s,a=.5){const r=V(e.min,e.max,a);_i(e,t,i,r,s)}function De(e,t){Jn(e.x,t.x,t.scaleX,t.scale,t.originX),Jn(e.y,t.y,t.scaleY,t.scale,t.originY)}function lo(e,t){return ao(Gd(e.getBoundingClientRect(),t))}function Xd(e,t,i){const s=lo(e,i),{scroll:a}=t;return a&&(Me(s.x,a.offset.x),Me(s.y,a.offset.y)),s}const Zd={x:"translateX",y:"translateY",z:"translateZ",transformPerspective:"perspective"},Jd=Ie.length;function Qd(e,t,i){let s="",a=!0;for(let r=0;r<Jd;r++){const o=Ie[r],l=e[o];if(l===void 0)continue;let c=!0;if(typeof l=="number")c=l===(o.startsWith("scale")?1:0);else{const d=parseFloat(l);c=o.startsWith("scale")?d===1:d===0}if(!c||i){const d=Xa(l,tn[o]);if(!c){a=!1;const h=Zd[o]||o;s+=`${h}(${d}) `}i&&(t[o]=d)}}return s=s.trim(),i?s=i(t,a?"":s):a&&(s="none"),s}function ln(e,t,i){const{style:s,vars:a,transformOrigin:r}=e;let o=!1,l=!1;for(const c in t){const d=t[c];if(Le.has(c)){o=!0;continue}else if(wa(c)){a[c]=d;continue}else{const h=Xa(d,tn[c]);c.startsWith("origin")?(l=!0,r[c]=h):s[c]=h}}if(t.transform||(o||i?s.transform=Qd(t,e.transform,i):s.transform&&(s.transform="none")),l){const{originX:c="50%",originY:d="50%",originZ:h=0}=r;s.transformOrigin=`${c} ${d} ${h}`}}function co(e,{style:t,vars:i},s,a){const r=e.style;let o;for(o in t)r[o]=t[o];a?.applyProjectionStyles(r,s);for(o in i)r.setProperty(o,i[o])}function Qn(e,t){return t.max===t.min?0:e/(t.max-t.min)*100}const ze={correct:(e,t)=>{if(!t.target)return e;if(typeof e=="string")if(_.test(e))e=parseFloat(e);else return e;const i=Qn(e,t.target.x),s=Qn(e,t.target.y);return`${i}% ${s}%`}},eh={correct:(e,{treeScale:t,projectionDelta:i})=>{const s=e,a=ue.parse(e);if(a.length>5)return s;const r=ue.createTransformer(e),o=typeof a[0]!="number"?1:0,l=i.x.scale*t.x,c=i.y.scale*t.y;a[0+o]/=l,a[1+o]/=c;const d=V(l,c,.5);return typeof a[2+o]=="number"&&(a[2+o]/=d),typeof a[3+o]=="number"&&(a[3+o]/=d),r(a)}},ki={borderRadius:{...ze,applyTo:["borderTopLeftRadius","borderTopRightRadius","borderBottomLeftRadius","borderBottomRightRadius"]},borderTopLeftRadius:ze,borderTopRightRadius:ze,borderBottomLeftRadius:ze,borderBottomRightRadius:ze,boxShadow:eh};function ho(e,{layout:t,layoutId:i}){return Le.has(e)||e.startsWith("origin")||(t||i!==void 0)&&(!!ki[e]||e==="opacity")}function cn(e,t,i){const s=e.style,a=t?.style,r={};if(!s)return r;for(const o in s)(q(s[o])||a&&q(a[o])||ho(o,e)||i?.getValue(o)?.liveStyle!==void 0)&&(r[o]=s[o]);return r}function th(e){return window.getComputedStyle(e)}class ih extends so{constructor(){super(...arguments),this.type="html",this.renderInstance=co}readValueFromInstance(t,i){if(Le.has(i))return this.projection?.isProjecting?hi(i):bc(t,i);{const s=th(t),a=(wa(i)?s.getPropertyValue(i):s[i])||0;return typeof a=="string"?a.trim():a}}measureInstanceViewportBox(t,{transformPagePoint:i}){return lo(t,i)}build(t,i,s){ln(t,i,s.transformTemplate)}scrapeMotionValuesFromProps(t,i,s){return cn(t,i,s)}}const nh={offset:"stroke-dashoffset",array:"stroke-dasharray"},sh={offset:"strokeDashoffset",array:"strokeDasharray"};function ah(e,t,i=1,s=0,a=!0){e.pathLength=1;const r=a?nh:sh;e[r.offset]=`${-s}`,e[r.array]=`${t} ${i}`}const oh=["offsetDistance","offsetPath","offsetRotate","offsetAnchor"];function uo(e,{attrX:t,attrY:i,attrScale:s,pathLength:a,pathSpacing:r=1,pathOffset:o=0,...l},c,d,h){if(ln(e,l,d),c){e.style.viewBox&&(e.attrs.viewBox=e.style.viewBox);return}e.attrs=e.style,e.style={};const{attrs:u,style:p}=e;u.transform&&(p.transform=u.transform,delete u.transform),(p.transform||u.transformOrigin)&&(p.transformOrigin=u.transformOrigin??"50% 50%",delete u.transformOrigin),p.transform&&(p.transformBox=h?.transformBox??"fill-box",delete u.transformBox);for(const m of oh)u[m]!==void 0&&(p[m]=u[m],delete u[m]);t!==void 0&&(u.x=t),i!==void 0&&(u.y=i),s!==void 0&&(u.scale=s),a!==void 0&&ah(u,a,r,o,!1)}const po=new Set(["baseFrequency","diffuseConstant","kernelMatrix","kernelUnitLength","keySplines","keyTimes","limitingConeAngle","markerHeight","markerWidth","numOctaves","targetX","targetY","surfaceScale","specularConstant","specularExponent","stdDeviation","tableValues","viewBox","gradientTransform","pathLength","startOffset","textLength","lengthAdjust"]),mo=e=>typeof e=="string"&&e.toLowerCase()==="svg";function rh(e,t,i,s){co(e,t,void 0,s);for(const a in t.attrs)e.setAttribute(po.has(a)?a:en(a),t.attrs[a])}function fo(e,t,i){const s=cn(e,t,i);for(const a in e)if(q(e[a])||q(t[a])){const r=Ie.indexOf(a)!==-1?"attr"+a.charAt(0).toUpperCase()+a.substring(1):a;s[r]=e[a]}return s}class lh extends so{constructor(){super(...arguments),this.type="svg",this.isSVGTag=!1,this.measureInstanceViewportBox=O}getBaseTargetFromProps(t,i){return t[i]}readValueFromInstance(t,i){if(Le.has(i)){const s=Ya(i);return s&&s.default||0}return i=po.has(i)?i:en(i),t.getAttribute(i)}scrapeMotionValuesFromProps(t,i,s){return fo(t,i,s)}build(t,i,s){uo(t,i,this.isSVGTag,s.transformTemplate,s.style)}renderInstance(t,i,s,a){rh(t,i,s,a)}mount(t){this.isSVGTag=mo(t.tagName),super.mount(t)}}const ch=rn.length;function go(e){if(!e)return;if(!e.isControllingVariants){const i=e.parent?go(e.parent)||{}:{};return e.props.initial!==void 0&&(i.initial=e.props.initial),i}const t={};for(let i=0;i<ch;i++){const s=rn[i],a=e.props[s];(Ze(a)||a===!1)&&(t[s]=a)}return t}function vo(e,t){if(!Array.isArray(t))return!1;const i=t.length;if(i!==e.length)return!1;for(let s=0;s<i;s++)if(t[s]!==e[s])return!1;return!0}const dh=[...on].reverse(),hh=on.length;function uh(e){return t=>Promise.all(t.map(({animation:i,options:s})=>cd(e,i,s)))}function ph(e){let t=uh(e),i=es(),s=!0;const a=c=>(d,h)=>{const u=Ee(e,h,c==="exit"?e.presenceContext?.custom:void 0);if(u){const{transition:p,transitionEnd:m,...g}=u;d={...d,...g,...m}}return d};function r(c){t=c(e)}function o(c){const{props:d}=e,h=go(e.parent)||{},u=[],p=new Set;let m={},g=1/0;for(let y=0;y<hh;y++){const v=dh[y],w=i[v],b=d[v]!==void 0?d[v]:h[v],j=Ze(b),k=v===c?w.isActive:null;k===!1&&(g=y);let T=b===h[v]&&b!==d[v]&&j;if(T&&s&&e.manuallyAnimateOnMount&&(T=!1),w.protectedKeys={...m},!w.isActive&&k===null||!b&&!w.prevProp||Mt(b)||typeof b=="boolean")continue;const N=mh(w.prevProp,b);let S=N||v===c&&w.isActive&&!T&&j||y>g&&j,C=!1;const R=Array.isArray(b)?b:[b];let G=R.reduce(a(v),{});k===!1&&(G={});const{prevResolvedValues:oe={}}=w,fe={...oe,...G},Be=D=>{S=!0,p.has(D)&&(C=!0,p.delete(D)),w.needsAnimating[D]=!0;const L=e.getValue(D);L&&(L.liveStyle=!1)};for(const D in fe){const L=G[D],P=oe[D];if(m.hasOwnProperty(D))continue;let E=!1;vi(L)&&vi(P)?E=!vo(L,P):E=L!==P,E?L!=null?Be(D):p.add(D):L!==void 0&&p.has(D)?Be(D):w.protectedKeys[D]=!0}w.prevProp=b,w.prevResolvedValues=G,w.isActive&&(m={...m,...G}),s&&e.blockInitialAnimation&&(S=!1);const st=T&&N;S&&(!st||C)&&u.push(...R.map(D=>{const L={type:v};if(typeof D=="string"&&s&&!st&&e.manuallyAnimateOnMount&&e.parent){const{parent:P}=e,E=Ee(P,D);if(P.enteringChildren&&E){const{delayChildren:F}=E.transition||{};L.delay=Ba(P.enteringChildren,e,F)}}return{animation:D,options:L}}))}if(p.size){const y={};if(typeof d.initial!="boolean"){const v=Ee(e,Array.isArray(d.initial)?d.initial[0]:d.initial);v&&v.transition&&(y.transition=v.transition)}p.forEach(v=>{const w=e.getBaseTarget(v),b=e.getValue(v);b&&(b.liveStyle=!0),y[v]=w??null}),u.push({animation:y})}let x=!!u.length;return s&&(d.initial===!1||d.initial===d.animate)&&!e.manuallyAnimateOnMount&&(x=!1),s=!1,x?t(u):Promise.resolve()}function l(c,d){if(i[c].isActive===d)return Promise.resolve();e.variantChildren?.forEach(u=>u.animationState?.setActive(c,d)),i[c].isActive=d;const h=o(c);for(const u in i)i[u].protectedKeys={};return h}return{animateChanges:o,setActive:l,setAnimateFunction:r,getState:()=>i,reset:()=>{i=es()}}}function mh(e,t){return typeof t=="string"?t!==e:Array.isArray(t)?!vo(t,e):!1}function ve(e=!1){return{isActive:e,protectedKeys:{},needsAnimating:{},prevResolvedValues:{}}}function es(){return{animate:ve(!0),whileInView:ve(),whileHover:ve(),whileTap:ve(),whileDrag:ve(),whileFocus:ve(),exit:ve()}}function ts(e,t){e.min=t.min,e.max=t.max}function J(e,t){ts(e.x,t.x),ts(e.y,t.y)}function is(e,t){e.translate=t.translate,e.scale=t.scale,e.originPoint=t.originPoint,e.origin=t.origin}const yo=1e-4,fh=1-yo,gh=1+yo,xo=.01,vh=0-xo,yh=0+xo;function $(e){return e.max-e.min}function xh(e,t,i){return Math.abs(e-t)<=i}function ns(e,t,i,s=.5){e.origin=s,e.originPoint=V(t.min,t.max,e.origin),e.scale=$(i)/$(t),e.translate=V(i.min,i.max,e.origin)-e.originPoint,(e.scale>=fh&&e.scale<=gh||isNaN(e.scale))&&(e.scale=1),(e.translate>=vh&&e.translate<=yh||isNaN(e.translate))&&(e.translate=0)}function Ue(e,t,i,s){ns(e.x,t.x,i.x,s?s.originX:void 0),ns(e.y,t.y,i.y,s?s.originY:void 0)}function ss(e,t,i){e.min=i.min+t.min,e.max=e.min+$(t)}function bh(e,t,i){ss(e.x,t.x,i.x),ss(e.y,t.y,i.y)}function as(e,t,i){e.min=t.min-i.min,e.max=e.min+$(t)}function Pt(e,t,i){as(e.x,t.x,i.x),as(e.y,t.y,i.y)}function os(e,t,i,s,a){return e-=t,e=Tt(e,1/i,s),a!==void 0&&(e=Tt(e,1/a,s)),e}function wh(e,t=0,i=1,s=.5,a,r=e,o=e){if(ne.test(t)&&(t=parseFloat(t),t=V(o.min,o.max,t/100)-o.min),typeof t!="number")return;let l=V(r.min,r.max,s);e===r&&(l-=t),e.min=os(e.min,t,i,l,a),e.max=os(e.max,t,i,l,a)}function rs(e,t,[i,s,a],r,o){wh(e,t[i],t[s],t[a],t.scale,r,o)}const jh=["x","scaleX","originX"],_h=["y","scaleY","originY"];function ls(e,t,i,s){rs(e.x,t,jh,i?i.x:void 0,s?s.x:void 0),rs(e.y,t,_h,i?i.y:void 0,s?s.y:void 0)}function cs(e){return e.translate===0&&e.scale===1}function bo(e){return cs(e.x)&&cs(e.y)}function ds(e,t){return e.min===t.min&&e.max===t.max}function kh(e,t){return ds(e.x,t.x)&&ds(e.y,t.y)}function hs(e,t){return Math.round(e.min)===Math.round(t.min)&&Math.round(e.max)===Math.round(t.max)}function wo(e,t){return hs(e.x,t.x)&&hs(e.y,t.y)}function us(e){return $(e.x)/$(e.y)}function ps(e,t){return e.translate===t.translate&&e.scale===t.scale&&e.originPoint===t.originPoint}function te(e){return[e("x"),e("y")]}function Sh(e,t,i){let s="";const a=e.x.translate/t.x,r=e.y.translate/t.y,o=i?.z||0;if((a||r||o)&&(s=`translate3d(${a}px, ${r}px, ${o}px) `),(t.x!==1||t.y!==1)&&(s+=`scale(${1/t.x}, ${1/t.y}) `),i){const{transformPerspective:d,rotate:h,rotateX:u,rotateY:p,skewX:m,skewY:g}=i;d&&(s=`perspective(${d}px) ${s}`),h&&(s+=`rotate(${h}deg) `),u&&(s+=`rotateX(${u}deg) `),p&&(s+=`rotateY(${p}deg) `),m&&(s+=`skewX(${m}deg) `),g&&(s+=`skewY(${g}deg) `)}const l=e.x.scale*t.x,c=e.y.scale*t.y;return(l!==1||c!==1)&&(s+=`scale(${l}, ${c})`),s||"none"}const jo=["TopLeft","TopRight","BottomLeft","BottomRight"],Th=jo.length,ms=e=>typeof e=="string"?parseFloat(e):e,fs=e=>typeof e=="number"||_.test(e);function Ph(e,t,i,s,a,r){a?(e.opacity=V(0,i.opacity??1,Nh(s)),e.opacityExit=V(t.opacity??1,0,Ch(s))):r&&(e.opacity=V(t.opacity??1,i.opacity??1,s));for(let o=0;o<Th;o++){const l=`border${jo[o]}Radius`;let c=gs(t,l),d=gs(i,l);if(c===void 0&&d===void 0)continue;c||(c=0),d||(d=0),c===0||d===0||fs(c)===fs(d)?(e[l]=Math.max(V(ms(c),ms(d),s),0),(ne.test(d)||ne.test(c))&&(e[l]+="%")):e[l]=d}(t.rotate||i.rotate)&&(e.rotate=V(t.rotate||0,i.rotate||0,s))}function gs(e,t){return e[t]!==void 0?e[t]:e.borderRadius}const Nh=_o(0,.5,fa),Ch=_o(.5,.95,Z);function _o(e,t,i){return s=>s<e?0:s>t?1:i(Ge(e,t,s))}function Ah(e,t,i){const s=q(e)?e:Re(e);return s.start(Ji("",s,t,i)),s.animation}function Je(e,t,i,s={passive:!0}){return e.addEventListener(t,i,s),()=>e.removeEventListener(t,i)}const Mh=(e,t)=>e.depth-t.depth;class Dh{constructor(){this.children=[],this.isDirty=!1}add(t){Vi(this.children,t),this.isDirty=!0}remove(t){Ii(this.children,t),this.isDirty=!0}forEach(t){this.isDirty&&this.children.sort(Mh),this.isDirty=!1,this.children.forEach(t)}}function Eh(e,t){const i=U.now(),s=({timestamp:a})=>{const r=a-i;r>=t&&(he(s),e(r-t))};return M.setup(s,!0),()=>he(s)}function ft(e){return q(e)?e.get():e}class Rh{constructor(){this.members=[]}add(t){Vi(this.members,t),t.scheduleRender()}remove(t){if(Ii(this.members,t),t===this.prevLead&&(this.prevLead=void 0),t===this.lead){const i=this.members[this.members.length-1];i&&this.promote(i)}}relegate(t){const i=this.members.findIndex(a=>t===a);if(i===0)return!1;let s;for(let a=i;a>=0;a--){const r=this.members[a];if(r.isPresent!==!1){s=r;break}}return s?(this.promote(s),!0):!1}promote(t,i){const s=this.lead;if(t!==s&&(this.prevLead=s,this.lead=t,t.show(),s)){s.instance&&s.scheduleRender(),t.scheduleRender();const a=s.options.layoutDependency,r=t.options.layoutDependency;a!==void 0&&r!==void 0&&a===r||(t.resumeFrom=s,i&&(t.resumeFrom.preserveOpacity=!0),s.snapshot&&(t.snapshot=s.snapshot,t.snapshot.latestValues=s.animationValues||s.latestValues),t.root&&t.root.isUpdating&&(t.isLayoutDirty=!0));const{crossfade:l}=t.options;l===!1&&s.hide()}}exitAnimationComplete(){this.members.forEach(t=>{const{options:i,resumingFrom:s}=t;i.onExitComplete&&i.onExitComplete(),s&&s.options.onExitComplete&&s.options.onExitComplete()})}scheduleRender(){this.members.forEach(t=>{t.instance&&t.scheduleRender(!1)})}removeLeadSnapshot(){this.lead&&this.lead.snapshot&&(this.lead.snapshot=void 0)}}const gt={hasAnimatedSinceResize:!0,hasEverUpdated:!1},Wt=["","X","Y","Z"],Vh=1e3;let Ih=0;function qt(e,t,i,s){const{latestValues:a}=t;a[e]&&(i[e]=a[e],t.setStaticValue(e,0),s&&(s[e]=0))}function ko(e){if(e.hasCheckedOptimisedAppear=!0,e.root===e)return;const{visualElement:t}=e.options;if(!t)return;const i=Wa(t);if(window.MotionHasOptimisedAnimation(i,"transform")){const{layout:a,layoutId:r}=e.options;window.MotionCancelOptimisedAnimation(i,"transform",M,!(a||r))}const{parent:s}=e;s&&!s.hasCheckedOptimisedAppear&&ko(s)}function So({attachResizeListener:e,defaultParent:t,measureScroll:i,checkIsScrollRoot:s,resetTransform:a}){return class{constructor(o={},l=t?.()){this.id=Ih++,this.animationId=0,this.animationCommitId=0,this.children=new Set,this.options={},this.isTreeAnimating=!1,this.isAnimationBlocked=!1,this.isLayoutDirty=!1,this.isProjectionDirty=!1,this.isSharedProjectionDirty=!1,this.isTransformDirty=!1,this.updateManuallyBlocked=!1,this.updateBlockedByResize=!1,this.isUpdating=!1,this.isSVG=!1,this.needsReset=!1,this.shouldResetTransform=!1,this.hasCheckedOptimisedAppear=!1,this.treeScale={x:1,y:1},this.eventHandlers=new Map,this.hasTreeAnimated=!1,this.layoutVersion=0,this.updateScheduled=!1,this.scheduleUpdate=()=>this.update(),this.projectionUpdateScheduled=!1,this.checkUpdateFailed=()=>{this.isUpdating&&(this.isUpdating=!1,this.clearAllSnapshots())},this.updateProjection=()=>{this.projectionUpdateScheduled=!1,this.nodes.forEach(Oh),this.nodes.forEach(Wh),this.nodes.forEach(qh),this.nodes.forEach(zh)},this.resolvedRelativeTargetAt=0,this.linkedParentVersion=0,this.hasProjected=!1,this.isVisible=!0,this.animationProgress=0,this.sharedNodes=new Map,this.latestValues=o,this.root=l?l.root||l:this,this.path=l?[...l.path,l]:[],this.parent=l,this.depth=l?l.depth+1:0;for(let c=0;c<this.path.length;c++)this.path[c].shouldResetTransform=!0;this.root===this&&(this.nodes=new Dh)}addEventListener(o,l){return this.eventHandlers.has(o)||this.eventHandlers.set(o,new Oi),this.eventHandlers.get(o).add(l)}notifyListeners(o,...l){const c=this.eventHandlers.get(o);c&&c.notify(...l)}hasListeners(o){return this.eventHandlers.has(o)}mount(o){if(this.instance)return;this.isSVG=an(o)&&!Bd(o),this.instance=o;const{layoutId:l,layout:c,visualElement:d}=this.options;if(d&&!d.current&&d.mount(o),this.root.nodes.add(this),this.parent&&this.parent.children.add(this),this.root.hasTreeAnimated&&(c||l)&&(this.isLayoutDirty=!0),e){let h,u=0;const p=()=>this.root.updateBlockedByResize=!1;M.read(()=>{u=window.innerWidth}),e(o,()=>{const m=window.innerWidth;m!==u&&(u=m,this.root.updateBlockedByResize=!0,h&&h(),h=Eh(p,250),gt.hasAnimatedSinceResize&&(gt.hasAnimatedSinceResize=!1,this.nodes.forEach(xs)))})}l&&this.root.registerSharedNode(l,this),this.options.animate!==!1&&d&&(l||c)&&this.addEventListener("didUpdate",({delta:h,hasLayoutChanged:u,hasRelativeLayoutChanged:p,layout:m})=>{if(this.isTreeAnimationBlocked()){this.target=void 0,this.relativeTarget=void 0;return}const g=this.options.transition||d.getDefaultTransition()||Kh,{onLayoutAnimationStart:x,onLayoutAnimationComplete:y}=d.getProps(),v=!this.targetLayout||!wo(this.targetLayout,m),w=!u&&p;if(this.options.layoutRoot||this.resumeFrom||w||u&&(v||!this.currentAnimation)){this.resumeFrom&&(this.resumingFrom=this.resumeFrom,this.resumingFrom.resumingFrom=void 0);const b={...Zi(g,"layout"),onPlay:x,onComplete:y};(d.shouldReduceMotion||this.options.layoutRoot)&&(b.delay=0,b.type=!1),this.startAnimation(b),this.setAnimationOrigin(h,w)}else u||xs(this),this.isLead()&&this.options.onExitComplete&&this.options.onExitComplete();this.targetLayout=m})}unmount(){this.options.layoutId&&this.willUpdate(),this.root.nodes.remove(this);const o=this.getStack();o&&o.remove(this),this.parent&&this.parent.children.delete(this),this.instance=void 0,this.eventHandlers.clear(),he(this.updateProjection)}blockUpdate(){this.updateManuallyBlocked=!0}unblockUpdate(){this.updateManuallyBlocked=!1}isUpdateBlocked(){return this.updateManuallyBlocked||this.updateBlockedByResize}isTreeAnimationBlocked(){return this.isAnimationBlocked||this.parent&&this.parent.isTreeAnimationBlocked()||!1}startUpdate(){this.isUpdateBlocked()||(this.isUpdating=!0,this.nodes&&this.nodes.forEach(Uh),this.animationId++)}getTransformTemplate(){const{visualElement:o}=this.options;return o&&o.getProps().transformTemplate}willUpdate(o=!0){if(this.root.hasTreeAnimated=!0,this.root.isUpdateBlocked()){this.options.onExitComplete&&this.options.onExitComplete();return}if(window.MotionCancelOptimisedAnimation&&!this.hasCheckedOptimisedAppear&&ko(this),!this.root.isUpdating&&this.root.startUpdate(),this.isLayoutDirty)return;this.isLayoutDirty=!0;for(let h=0;h<this.path.length;h++){const u=this.path[h];u.shouldResetTransform=!0,u.updateScroll("snapshot"),u.options.layoutRoot&&u.willUpdate(!1)}const{layoutId:l,layout:c}=this.options;if(l===void 0&&!c)return;const d=this.getTransformTemplate();this.prevTransformTemplateValue=d?d(this.latestValues,""):void 0,this.updateSnapshot(),o&&this.notifyListeners("willUpdate")}update(){if(this.updateScheduled=!1,this.isUpdateBlocked()){this.unblockUpdate(),this.clearAllSnapshots(),this.nodes.forEach(vs);return}if(this.animationId<=this.animationCommitId){this.nodes.forEach(ys);return}this.animationCommitId=this.animationId,this.isUpdating?(this.isUpdating=!1,this.nodes.forEach(Hh),this.nodes.forEach(Lh),this.nodes.forEach(Bh)):this.nodes.forEach(ys),this.clearAllSnapshots();const l=U.now();W.delta=se(0,1e3/60,l-W.timestamp),W.timestamp=l,W.isProcessing=!0,Vt.update.process(W),Vt.preRender.process(W),Vt.render.process(W),W.isProcessing=!1}didUpdate(){this.updateScheduled||(this.updateScheduled=!0,nn.read(this.scheduleUpdate))}clearAllSnapshots(){this.nodes.forEach(Fh),this.sharedNodes.forEach($h)}scheduleUpdateProjection(){this.projectionUpdateScheduled||(this.projectionUpdateScheduled=!0,M.preRender(this.updateProjection,!1,!0))}scheduleCheckAfterUnmount(){M.postRender(()=>{this.isLayoutDirty?this.root.didUpdate():this.root.checkUpdateFailed()})}updateSnapshot(){this.snapshot||!this.instance||(this.snapshot=this.measure(),this.snapshot&&!$(this.snapshot.measuredBox.x)&&!$(this.snapshot.measuredBox.y)&&(this.snapshot=void 0))}updateLayout(){if(!this.instance||(this.updateScroll(),!(this.options.alwaysMeasureLayout&&this.isLead())&&!this.isLayoutDirty))return;if(this.resumeFrom&&!this.resumeFrom.instance)for(let c=0;c<this.path.length;c++)this.path[c].updateScroll();const o=this.layout;this.layout=this.measure(!1),this.layoutVersion++,this.layoutCorrected=O(),this.isLayoutDirty=!1,this.projectionDelta=void 0,this.notifyListeners("measure",this.layout.layoutBox);const{visualElement:l}=this.options;l&&l.notify("LayoutMeasure",this.layout.layoutBox,o?o.layoutBox:void 0)}updateScroll(o="measure"){let l=!!(this.options.layoutScroll&&this.instance);if(this.scroll&&this.scroll.animationId===this.root.animationId&&this.scroll.phase===o&&(l=!1),l&&this.instance){const c=s(this.instance);this.scroll={animationId:this.root.animationId,phase:o,isRoot:c,offset:i(this.instance),wasRoot:this.scroll?this.scroll.isRoot:c}}}resetTransform(){if(!a)return;const o=this.isLayoutDirty||this.shouldResetTransform||this.options.alwaysMeasureLayout,l=this.projectionDelta&&!bo(this.projectionDelta),c=this.getTransformTemplate(),d=c?c(this.latestValues,""):void 0,h=d!==this.prevTransformTemplateValue;o&&this.instance&&(l||xe(this.latestValues)||h)&&(a(this.instance,d),this.shouldResetTransform=!1,this.scheduleRender())}measure(o=!0){const l=this.measurePageBox();let c=this.removeElementScroll(l);return o&&(c=this.removeTransform(c)),Xh(c),{animationId:this.root.animationId,measuredBox:l,layoutBox:c,latestValues:{},source:this.id}}measurePageBox(){const{visualElement:o}=this.options;if(!o)return O();const l=o.measureViewportBox();if(!(this.scroll?.wasRoot||this.path.some(Zh))){const{scroll:d}=this.root;d&&(Me(l.x,d.offset.x),Me(l.y,d.offset.y))}return l}removeElementScroll(o){const l=O();if(J(l,o),this.scroll?.wasRoot)return l;for(let c=0;c<this.path.length;c++){const d=this.path[c],{scroll:h,options:u}=d;d!==this.root&&h&&u.layoutScroll&&(h.wasRoot&&J(l,o),Me(l.x,h.offset.x),Me(l.y,h.offset.y))}return l}applyTransform(o,l=!1){const c=O();J(c,o);for(let d=0;d<this.path.length;d++){const h=this.path[d];!l&&h.options.layoutScroll&&h.scroll&&h!==h.root&&De(c,{x:-h.scroll.offset.x,y:-h.scroll.offset.y}),xe(h.latestValues)&&De(c,h.latestValues)}return xe(this.latestValues)&&De(c,this.latestValues),c}removeTransform(o){const l=O();J(l,o);for(let c=0;c<this.path.length;c++){const d=this.path[c];if(!d.instance||!xe(d.latestValues))continue;ji(d.latestValues)&&d.updateSnapshot();const h=O(),u=d.measurePageBox();J(h,u),ls(l,d.latestValues,d.snapshot?d.snapshot.layoutBox:void 0,h)}return xe(this.latestValues)&&ls(l,this.latestValues),l}setTargetDelta(o){this.targetDelta=o,this.root.scheduleUpdateProjection(),this.isProjectionDirty=!0}setOptions(o){this.options={...this.options,...o,crossfade:o.crossfade!==void 0?o.crossfade:!0}}clearMeasurements(){this.scroll=void 0,this.layout=void 0,this.snapshot=void 0,this.prevTransformTemplateValue=void 0,this.targetDelta=void 0,this.target=void 0,this.isLayoutDirty=!1}forceRelativeParentToResolveTarget(){this.relativeParent&&this.relativeParent.resolvedRelativeTargetAt!==W.timestamp&&this.relativeParent.resolveTargetDelta(!0)}resolveTargetDelta(o=!1){const l=this.getLead();this.isProjectionDirty||(this.isProjectionDirty=l.isProjectionDirty),this.isTransformDirty||(this.isTransformDirty=l.isTransformDirty),this.isSharedProjectionDirty||(this.isSharedProjectionDirty=l.isSharedProjectionDirty);const c=!!this.resumingFrom||this!==l;if(!(o||c&&this.isSharedProjectionDirty||this.isProjectionDirty||this.parent?.isProjectionDirty||this.attemptToResolveRelativeTarget||this.root.updateBlockedByResize))return;const{layout:h,layoutId:u}=this.options;if(!this.layout||!(h||u))return;this.resolvedRelativeTargetAt=W.timestamp;const p=this.getClosestProjectingParent();p&&this.linkedParentVersion!==p.layoutVersion&&!p.options.layoutRoot&&this.removeRelativeTarget(),!this.targetDelta&&!this.relativeTarget&&(p&&p.layout?this.createRelativeTarget(p,this.layout.layoutBox,p.layout.layoutBox):this.removeRelativeTarget()),!(!this.relativeTarget&&!this.targetDelta)&&(this.target||(this.target=O(),this.targetWithTransforms=O()),this.relativeTarget&&this.relativeTargetOrigin&&this.relativeParent&&this.relativeParent.target?(this.forceRelativeParentToResolveTarget(),bh(this.target,this.relativeTarget,this.relativeParent.target)):this.targetDelta?(this.resumingFrom?this.target=this.applyTransform(this.layout.layoutBox):J(this.target,this.layout.layoutBox),ro(this.target,this.targetDelta)):J(this.target,this.layout.layoutBox),this.attemptToResolveRelativeTarget&&(this.attemptToResolveRelativeTarget=!1,p&&!!p.resumingFrom==!!this.resumingFrom&&!p.options.layoutScroll&&p.target&&this.animationProgress!==1?this.createRelativeTarget(p,this.target,p.target):this.relativeParent=this.relativeTarget=void 0))}getClosestProjectingParent(){if(!(!this.parent||ji(this.parent.latestValues)||oo(this.parent.latestValues)))return this.parent.isProjecting()?this.parent:this.parent.getClosestProjectingParent()}isProjecting(){return!!((this.relativeTarget||this.targetDelta||this.options.layoutRoot)&&this.layout)}createRelativeTarget(o,l,c){this.relativeParent=o,this.linkedParentVersion=o.layoutVersion,this.forceRelativeParentToResolveTarget(),this.relativeTarget=O(),this.relativeTargetOrigin=O(),Pt(this.relativeTargetOrigin,l,c),J(this.relativeTarget,this.relativeTargetOrigin)}removeRelativeTarget(){this.relativeParent=this.relativeTarget=void 0}calcProjection(){const o=this.getLead(),l=!!this.resumingFrom||this!==o;let c=!0;if((this.isProjectionDirty||this.parent?.isProjectionDirty)&&(c=!1),l&&(this.isSharedProjectionDirty||this.isTransformDirty)&&(c=!1),this.resolvedRelativeTargetAt===W.timestamp&&(c=!1),c)return;const{layout:d,layoutId:h}=this.options;if(this.isTreeAnimating=!!(this.parent&&this.parent.isTreeAnimating||this.currentAnimation||this.pendingAnimation),this.isTreeAnimating||(this.targetDelta=this.relativeTarget=void 0),!this.layout||!(d||h))return;J(this.layoutCorrected,this.layout.layoutBox);const u=this.treeScale.x,p=this.treeScale.y;Kd(this.layoutCorrected,this.treeScale,this.path,l),o.layout&&!o.target&&(this.treeScale.x!==1||this.treeScale.y!==1)&&(o.target=o.layout.layoutBox,o.targetWithTransforms=O());const{target:m}=o;if(!m){this.prevProjectionDelta&&(this.createProjectionDeltas(),this.scheduleRender());return}!this.projectionDelta||!this.prevProjectionDelta?this.createProjectionDeltas():(is(this.prevProjectionDelta.x,this.projectionDelta.x),is(this.prevProjectionDelta.y,this.projectionDelta.y)),Ue(this.projectionDelta,this.layoutCorrected,m,this.latestValues),(this.treeScale.x!==u||this.treeScale.y!==p||!ps(this.projectionDelta.x,this.prevProjectionDelta.x)||!ps(this.projectionDelta.y,this.prevProjectionDelta.y))&&(this.hasProjected=!0,this.scheduleRender(),this.notifyListeners("projectionUpdate",m))}hide(){this.isVisible=!1}show(){this.isVisible=!0}scheduleRender(o=!0){if(this.options.visualElement?.scheduleRender(),o){const l=this.getStack();l&&l.scheduleRender()}this.resumingFrom&&!this.resumingFrom.instance&&(this.resumingFrom=void 0)}createProjectionDeltas(){this.prevProjectionDelta=Ae(),this.projectionDelta=Ae(),this.projectionDeltaWithTransform=Ae()}setAnimationOrigin(o,l=!1){const c=this.snapshot,d=c?c.latestValues:{},h={...this.latestValues},u=Ae();(!this.relativeParent||!this.relativeParent.options.layoutRoot)&&(this.relativeTarget=this.relativeTargetOrigin=void 0),this.attemptToResolveRelativeTarget=!l;const p=O(),m=c?c.source:void 0,g=this.layout?this.layout.source:void 0,x=m!==g,y=this.getStack(),v=!y||y.members.length<=1,w=!!(x&&!v&&this.options.crossfade===!0&&!this.path.some(Gh));this.animationProgress=0;let b;this.mixTargetDelta=j=>{const k=j/1e3;bs(u.x,o.x,k),bs(u.y,o.y,k),this.setTargetDelta(u),this.relativeTarget&&this.relativeTargetOrigin&&this.layout&&this.relativeParent&&this.relativeParent.layout&&(Pt(p,this.layout.layoutBox,this.relativeParent.layout.layoutBox),Yh(this.relativeTarget,this.relativeTargetOrigin,p,k),b&&kh(this.relativeTarget,b)&&(this.isProjectionDirty=!1),b||(b=O()),J(b,this.relativeTarget)),x&&(this.animationValues=h,Ph(h,d,this.latestValues,k,w,v)),this.root.scheduleUpdateProjection(),this.scheduleRender(),this.animationProgress=k},this.mixTargetDelta(this.options.layoutRoot?1e3:0)}startAnimation(o){this.notifyListeners("animationStart"),this.currentAnimation?.stop(),this.resumingFrom?.currentAnimation?.stop(),this.pendingAnimation&&(he(this.pendingAnimation),this.pendingAnimation=void 0),this.pendingAnimation=M.update(()=>{gt.hasAnimatedSinceResize=!0,this.motionValue||(this.motionValue=Re(0)),this.currentAnimation=Ah(this.motionValue,[0,1e3],{...o,velocity:0,isSync:!0,onUpdate:l=>{this.mixTargetDelta(l),o.onUpdate&&o.onUpdate(l)},onStop:()=>{},onComplete:()=>{o.onComplete&&o.onComplete(),this.completeAnimation()}}),this.resumingFrom&&(this.resumingFrom.currentAnimation=this.currentAnimation),this.pendingAnimation=void 0})}completeAnimation(){this.resumingFrom&&(this.resumingFrom.currentAnimation=void 0,this.resumingFrom.preserveOpacity=void 0);const o=this.getStack();o&&o.exitAnimationComplete(),this.resumingFrom=this.currentAnimation=this.animationValues=void 0,this.notifyListeners("animationComplete")}finishAnimation(){this.currentAnimation&&(this.mixTargetDelta&&this.mixTargetDelta(Vh),this.currentAnimation.stop()),this.completeAnimation()}applyTransformsToTarget(){const o=this.getLead();let{targetWithTransforms:l,target:c,layout:d,latestValues:h}=o;if(!(!l||!c||!d)){if(this!==o&&this.layout&&d&&To(this.options.animationType,this.layout.layoutBox,d.layoutBox)){c=this.target||O();const u=$(this.layout.layoutBox.x);c.x.min=o.target.x.min,c.x.max=c.x.min+u;const p=$(this.layout.layoutBox.y);c.y.min=o.target.y.min,c.y.max=c.y.min+p}J(l,c),De(l,h),Ue(this.projectionDeltaWithTransform,this.layoutCorrected,l,h)}}registerSharedNode(o,l){this.sharedNodes.has(o)||this.sharedNodes.set(o,new Rh),this.sharedNodes.get(o).add(l);const d=l.options.initialPromotionConfig;l.promote({transition:d?d.transition:void 0,preserveFollowOpacity:d&&d.shouldPreserveFollowOpacity?d.shouldPreserveFollowOpacity(l):void 0})}isLead(){const o=this.getStack();return o?o.lead===this:!0}getLead(){const{layoutId:o}=this.options;return o?this.getStack()?.lead||this:this}getPrevLead(){const{layoutId:o}=this.options;return o?this.getStack()?.prevLead:void 0}getStack(){const{layoutId:o}=this.options;if(o)return this.root.sharedNodes.get(o)}promote({needsReset:o,transition:l,preserveFollowOpacity:c}={}){const d=this.getStack();d&&d.promote(this,c),o&&(this.projectionDelta=void 0,this.needsReset=!0),l&&this.setOptions({transition:l})}relegate(){const o=this.getStack();return o?o.relegate(this):!1}resetSkewAndRotation(){const{visualElement:o}=this.options;if(!o)return;let l=!1;const{latestValues:c}=o;if((c.z||c.rotate||c.rotateX||c.rotateY||c.rotateZ||c.skewX||c.skewY)&&(l=!0),!l)return;const d={};c.z&&qt("z",o,d,this.animationValues);for(let h=0;h<Wt.length;h++)qt(`rotate${Wt[h]}`,o,d,this.animationValues),qt(`skew${Wt[h]}`,o,d,this.animationValues);o.render();for(const h in d)o.setStaticValue(h,d[h]),this.animationValues&&(this.animationValues[h]=d[h]);o.scheduleRender()}applyProjectionStyles(o,l){if(!this.instance||this.isSVG)return;if(!this.isVisible){o.visibility="hidden";return}const c=this.getTransformTemplate();if(this.needsReset){this.needsReset=!1,o.visibility="",o.opacity="",o.pointerEvents=ft(l?.pointerEvents)||"",o.transform=c?c(this.latestValues,""):"none";return}const d=this.getLead();if(!this.projectionDelta||!this.layout||!d.target){this.options.layoutId&&(o.opacity=this.latestValues.opacity!==void 0?this.latestValues.opacity:1,o.pointerEvents=ft(l?.pointerEvents)||""),this.hasProjected&&!xe(this.latestValues)&&(o.transform=c?c({},""):"none",this.hasProjected=!1);return}o.visibility="";const h=d.animationValues||d.latestValues;this.applyTransformsToTarget();let u=Sh(this.projectionDeltaWithTransform,this.treeScale,h);c&&(u=c(h,u)),o.transform=u;const{x:p,y:m}=this.projectionDelta;o.transformOrigin=`${p.origin*100}% ${m.origin*100}% 0`,d.animationValues?o.opacity=d===this?h.opacity??this.latestValues.opacity??1:this.preserveOpacity?this.latestValues.opacity:h.opacityExit:o.opacity=d===this?h.opacity!==void 0?h.opacity:"":h.opacityExit!==void 0?h.opacityExit:0;for(const g in ki){if(h[g]===void 0)continue;const{correct:x,applyTo:y,isCSSVariable:v}=ki[g],w=u==="none"?h[g]:x(h[g],d);if(y){const b=y.length;for(let j=0;j<b;j++)o[y[j]]=w}else v?this.options.visualElement.renderState.vars[g]=w:o[g]=w}this.options.layoutId&&(o.pointerEvents=d===this?ft(l?.pointerEvents)||"":"none")}clearSnapshot(){this.resumeFrom=this.snapshot=void 0}resetTree(){this.root.nodes.forEach(o=>o.currentAnimation?.stop()),this.root.nodes.forEach(vs),this.root.sharedNodes.clear()}}}function Lh(e){e.updateLayout()}function Bh(e){const t=e.resumeFrom?.snapshot||e.snapshot;if(e.isLead()&&e.layout&&t&&e.hasListeners("didUpdate")){const{layoutBox:i,measuredBox:s}=e.layout,{animationType:a}=e.options,r=t.source!==e.layout.source;a==="size"?te(h=>{const u=r?t.measuredBox[h]:t.layoutBox[h],p=$(u);u.min=i[h].min,u.max=u.min+p}):To(a,t.layoutBox,i)&&te(h=>{const u=r?t.measuredBox[h]:t.layoutBox[h],p=$(i[h]);u.max=u.min+p,e.relativeTarget&&!e.currentAnimation&&(e.isProjectionDirty=!0,e.relativeTarget[h].max=e.relativeTarget[h].min+p)});const o=Ae();Ue(o,i,t.layoutBox);const l=Ae();r?Ue(l,e.applyTransform(s,!0),t.measuredBox):Ue(l,i,t.layoutBox);const c=!bo(o);let d=!1;if(!e.resumeFrom){const h=e.getClosestProjectingParent();if(h&&!h.resumeFrom){const{snapshot:u,layout:p}=h;if(u&&p){const m=O();Pt(m,t.layoutBox,u.layoutBox);const g=O();Pt(g,i,p.layoutBox),wo(m,g)||(d=!0),h.options.layoutRoot&&(e.relativeTarget=g,e.relativeTargetOrigin=m,e.relativeParent=h)}}}e.notifyListeners("didUpdate",{layout:i,snapshot:t,delta:l,layoutDelta:o,hasLayoutChanged:c,hasRelativeLayoutChanged:d})}else if(e.isLead()){const{onExitComplete:i}=e.options;i&&i()}e.options.transition=void 0}function Oh(e){e.parent&&(e.isProjecting()||(e.isProjectionDirty=e.parent.isProjectionDirty),e.isSharedProjectionDirty||(e.isSharedProjectionDirty=!!(e.isProjectionDirty||e.parent.isProjectionDirty||e.parent.isSharedProjectionDirty)),e.isTransformDirty||(e.isTransformDirty=e.parent.isTransformDirty))}function zh(e){e.isProjectionDirty=e.isSharedProjectionDirty=e.isTransformDirty=!1}function Fh(e){e.clearSnapshot()}function vs(e){e.clearMeasurements()}function ys(e){e.isLayoutDirty=!1}function Hh(e){const{visualElement:t}=e.options;t&&t.getProps().onBeforeLayoutMeasure&&t.notify("BeforeLayoutMeasure"),e.resetTransform()}function xs(e){e.finishAnimation(),e.targetDelta=e.relativeTarget=e.target=void 0,e.isProjectionDirty=!0}function Wh(e){e.resolveTargetDelta()}function qh(e){e.calcProjection()}function Uh(e){e.resetSkewAndRotation()}function $h(e){e.removeLeadSnapshot()}function bs(e,t,i){e.translate=V(t.translate,0,i),e.scale=V(t.scale,1,i),e.origin=t.origin,e.originPoint=t.originPoint}function ws(e,t,i,s){e.min=V(t.min,i.min,s),e.max=V(t.max,i.max,s)}function Yh(e,t,i,s){ws(e.x,t.x,i.x,s),ws(e.y,t.y,i.y,s)}function Gh(e){return e.animationValues&&e.animationValues.opacityExit!==void 0}const Kh={duration:.45,ease:[.4,0,.1,1]},js=e=>typeof navigator<"u"&&navigator.userAgent&&navigator.userAgent.toLowerCase().includes(e),_s=js("applewebkit/")&&!js("chrome/")?Math.round:Z;function ks(e){e.min=_s(e.min),e.max=_s(e.max)}function Xh(e){ks(e.x),ks(e.y)}function To(e,t,i){return e==="position"||e==="preserve-aspect"&&!xh(us(t),us(i),.2)}function Zh(e){return e!==e.root&&e.scroll?.wasRoot}const Jh=So({attachResizeListener:(e,t)=>Je(e,"resize",t),measureScroll:()=>({x:document.documentElement.scrollLeft||document.body?.scrollLeft||0,y:document.documentElement.scrollTop||document.body?.scrollTop||0}),checkIsScrollRoot:()=>!0}),Ut={current:void 0},Po=So({measureScroll:e=>({x:e.scrollLeft,y:e.scrollTop}),defaultParent:()=>{if(!Ut.current){const e=new Jh({});e.mount(window),e.setOptions({layoutScroll:!0}),Ut.current=e}return Ut.current},resetTransform:(e,t)=>{e.style.transform=t!==void 0?t:"none"},checkIsScrollRoot:e=>window.getComputedStyle(e).position==="fixed"}),No=f.createContext({transformPagePoint:e=>e,isStatic:!1,reducedMotion:"never"});function Qh(e=!0){const t=f.useContext(Ri);if(t===null)return[!0,null];const{isPresent:i,onExitComplete:s,register:a}=t,r=f.useId();f.useEffect(()=>{if(e)return a(r)},[e]);const o=f.useCallback(()=>e&&s&&s(r),[r,s,e]);return!i&&s?[!1,o]:[!0]}const Co=f.createContext({strict:!1}),Ss={animation:["animate","variants","whileHover","whileTap","exit","whileInView","whileFocus","whileDrag"],exit:["exit"],drag:["drag","dragControls"],focus:["whileFocus"],hover:["whileHover","onHoverStart","onHoverEnd"],tap:["whileTap","onTap","onTapStart","onTapCancel"],pan:["onPan","onPanStart","onPanSessionStart","onPanEnd"],inView:["whileInView","onViewportEnter","onViewportLeave"],layout:["layout","layoutId"]};let Ts=!1;function eu(){if(Ts)return;const e={};for(const t in Ss)e[t]={isEnabled:i=>Ss[t].some(s=>!!i[s])};no(e),Ts=!0}function Ao(){return eu(),Ud()}function tu(e){const t=Ao();for(const i in e)t[i]={...t[i],...e[i]};no(t)}const iu=new Set(["animate","exit","variants","initial","style","values","variants","transition","transformTemplate","custom","inherit","onBeforeLayoutMeasure","onAnimationStart","onAnimationComplete","onUpdate","onDragStart","onDrag","onDragEnd","onMeasureDragConstraints","onDirectionLock","onDragTransitionEnd","_dragX","_dragY","onHoverStart","onHoverEnd","onViewportEnter","onViewportLeave","globalTapTarget","propagate","ignoreStrict","viewport"]);function Nt(e){return e.startsWith("while")||e.startsWith("drag")&&e!=="draggable"||e.startsWith("layout")||e.startsWith("onTap")||e.startsWith("onPan")||e.startsWith("onLayout")||iu.has(e)}let Mo=e=>!Nt(e);function nu(e){typeof e=="function"&&(Mo=t=>t.startsWith("on")?!Nt(t):e(t))}try{nu(require("@emotion/is-prop-valid").default)}catch{}function su(e,t,i){const s={};for(const a in e)a==="values"&&typeof e.values=="object"||(Mo(a)||i===!0&&Nt(a)||!t&&!Nt(a)||e.draggable&&a.startsWith("onDrag"))&&(s[a]=e[a]);return s}const Et=f.createContext({});function au(e,t){if(Dt(e)){const{initial:i,animate:s}=e;return{initial:i===!1||Ze(i)?i:void 0,animate:Ze(s)?s:void 0}}return e.inherit!==!1?t:{}}function ou(e){const{initial:t,animate:i}=au(e,f.useContext(Et));return f.useMemo(()=>({initial:t,animate:i}),[Ps(t),Ps(i)])}function Ps(e){return Array.isArray(e)?e.join(" "):e}const dn=()=>({style:{},transform:{},transformOrigin:{},vars:{}});function Do(e,t,i){for(const s in t)!q(t[s])&&!ho(s,i)&&(e[s]=t[s])}function ru({transformTemplate:e},t){return f.useMemo(()=>{const i=dn();return ln(i,t,e),Object.assign({},i.vars,i.style)},[t])}function lu(e,t){const i=e.style||{},s={};return Do(s,i,e),Object.assign(s,ru(e,t)),s}function cu(e,t){const i={},s=lu(e,t);return e.drag&&e.dragListener!==!1&&(i.draggable=!1,s.userSelect=s.WebkitUserSelect=s.WebkitTouchCallout="none",s.touchAction=e.drag===!0?"none":`pan-${e.drag==="x"?"y":"x"}`),e.tabIndex===void 0&&(e.onTap||e.onTapStart||e.whileTap)&&(i.tabIndex=0),i.style=s,i}const Eo=()=>({...dn(),attrs:{}});function du(e,t,i,s){const a=f.useMemo(()=>{const r=Eo();return uo(r,t,mo(s),e.transformTemplate,e.style),{...r.attrs,style:{...r.style}}},[t]);if(e.style){const r={};Do(r,e.style,e),a.style={...r,...a.style}}return a}const hu=["animate","circle","defs","desc","ellipse","g","image","line","filter","marker","mask","metadata","path","pattern","polygon","polyline","rect","stop","switch","symbol","svg","text","tspan","use","view"];function hn(e){return typeof e!="string"||e.includes("-")?!1:!!(hu.indexOf(e)>-1||/[A-Z]/u.test(e))}function uu(e,t,i,{latestValues:s},a,r=!1,o){const c=(o??hn(e)?du:cu)(t,s,a,e),d=su(t,typeof e=="string",r),h=e!==f.Fragment?{...d,...c,ref:i}:{},{children:u}=t,p=f.useMemo(()=>q(u)?u.get():u,[u]);return f.createElement(e,{...h,children:p})}function pu({scrapeMotionValuesFromProps:e,createRenderState:t},i,s,a){return{latestValues:mu(i,s,a,e),renderState:t()}}function mu(e,t,i,s){const a={},r=s(e,{});for(const p in r)a[p]=ft(r[p]);let{initial:o,animate:l}=e;const c=Dt(e),d=io(e);t&&d&&!c&&e.inherit!==!1&&(o===void 0&&(o=t.initial),l===void 0&&(l=t.animate));let h=i?i.initial===!1:!1;h=h||o===!1;const u=h?l:o;if(u&&typeof u!="boolean"&&!Mt(u)){const p=Array.isArray(u)?u:[u];for(let m=0;m<p.length;m++){const g=Qi(e,p[m]);if(g){const{transitionEnd:x,transition:y,...v}=g;for(const w in v){let b=v[w];if(Array.isArray(b)){const j=h?b.length-1:0;b=b[j]}b!==null&&(a[w]=b)}for(const w in x)a[w]=x[w]}}}return a}const Ro=e=>(t,i)=>{const s=f.useContext(Et),a=f.useContext(Ri),r=()=>pu(e,t,s,a);return i?r():gl(r)},fu=Ro({scrapeMotionValuesFromProps:cn,createRenderState:dn}),gu=Ro({scrapeMotionValuesFromProps:fo,createRenderState:Eo}),vu=Symbol.for("motionComponentSymbol");function yu(e,t,i){const s=f.useRef(i);f.useInsertionEffect(()=>{s.current=i});const a=f.useRef(null);return f.useCallback(r=>{r&&e.onMount?.(r),t&&(r?t.mount(r):t.unmount());const o=s.current;if(typeof o=="function")if(r){const l=o(r);typeof l=="function"&&(a.current=l)}else a.current?(a.current(),a.current=null):o(r);else o&&(o.current=r)},[t])}const Vo=f.createContext({});function Te(e){return e&&typeof e=="object"&&Object.prototype.hasOwnProperty.call(e,"current")}function xu(e,t,i,s,a,r){const{visualElement:o}=f.useContext(Et),l=f.useContext(Co),c=f.useContext(Ri),d=f.useContext(No),h=d.reducedMotion,u=d.skipAnimations,p=f.useRef(null),m=f.useRef(!1);s=s||l.renderer,!p.current&&s&&(p.current=s(e,{visualState:t,parent:o,props:i,presenceContext:c,blockInitialAnimation:c?c.initial===!1:!1,reducedMotionConfig:h,skipAnimations:u,isSVG:r}),m.current&&p.current&&(p.current.manuallyAnimateOnMount=!0));const g=p.current,x=f.useContext(Vo);g&&!g.projection&&a&&(g.type==="html"||g.type==="svg")&&bu(p.current,i,a,x);const y=f.useRef(!1);f.useInsertionEffect(()=>{g&&y.current&&g.update(i,c)});const v=i[Ha],w=f.useRef(!!v&&!window.MotionHandoffIsComplete?.(v)&&window.MotionHasOptimisedAnimation?.(v));return vl(()=>{m.current=!0,g&&(y.current=!0,window.MotionIsMounted=!0,g.updateFeatures(),g.scheduleRenderMicrotask(),w.current&&g.animationState&&g.animationState.animateChanges())}),f.useEffect(()=>{g&&(!w.current&&g.animationState&&g.animationState.animateChanges(),w.current&&(queueMicrotask(()=>{window.MotionHandoffMarkAsComplete?.(v)}),w.current=!1),g.enteringChildren=void 0)}),g}function bu(e,t,i,s){const{layoutId:a,layout:r,drag:o,dragConstraints:l,layoutScroll:c,layoutRoot:d,layoutCrossfade:h}=t;e.projection=new i(e.latestValues,t["data-framer-portal-id"]?void 0:Io(e.parent)),e.projection.setOptions({layoutId:a,layout:r,alwaysMeasureLayout:!!o||l&&Te(l),visualElement:e,animationType:typeof r=="string"?r:"both",initialPromotionConfig:s,crossfade:h,layoutScroll:c,layoutRoot:d})}function Io(e){if(e)return e.options.allowProjection!==!1?e.projection:Io(e.parent)}function $t(e,{forwardMotionProps:t=!1,type:i}={},s,a){s&&tu(s);const r=i?i==="svg":hn(e),o=r?gu:fu;function l(d,h){let u;const p={...f.useContext(No),...d,layoutId:wu(d)},{isStatic:m}=p,g=ou(d),x=o(d,m);if(!m&&sa){ju();const y=_u(p);u=y.MeasureLayout,g.visualElement=xu(e,x,p,a,y.ProjectionNode,r)}return n.jsxs(Et.Provider,{value:g,children:[u&&g.visualElement?n.jsx(u,{visualElement:g.visualElement,...p}):null,uu(e,d,yu(x,g.visualElement,h),x,m,t,r)]})}l.displayName=`motion.${typeof e=="string"?e:`create(${e.displayName??e.name??""})`}`;const c=f.forwardRef(l);return c[vu]=e,c}function wu({layoutId:e}){const t=f.useContext(na).id;return t&&e!==void 0?t+"-"+e:e}function ju(e,t){f.useContext(Co).strict}function _u(e){const t=Ao(),{drag:i,layout:s}=t;if(!i&&!s)return{};const a={...i,...s};return{MeasureLayout:i?.isEnabled(e)||s?.isEnabled(e)?a.MeasureLayout:void 0,ProjectionNode:a.ProjectionNode}}function ku(e,t){if(typeof Proxy>"u")return $t;const i=new Map,s=(r,o)=>$t(r,o,e,t),a=(r,o)=>s(r,o);return new Proxy(a,{get:(r,o)=>o==="create"?s:(i.has(o)||i.set(o,$t(o,void 0,e,t)),i.get(o))})}const Su=(e,t)=>t.isSVG??hn(e)?new lh(t):new ih(t,{allowProjection:e!==f.Fragment});class Tu extends me{constructor(t){super(t),t.animationState||(t.animationState=ph(t))}updateAnimationControlsSubscription(){const{animate:t}=this.node.getProps();Mt(t)&&(this.unmountControls=t.subscribe(this.node))}mount(){this.updateAnimationControlsSubscription()}update(){const{animate:t}=this.node.getProps(),{animate:i}=this.node.prevProps||{};t!==i&&this.updateAnimationControlsSubscription()}unmount(){this.node.animationState.reset(),this.unmountControls?.()}}let Pu=0;class Nu extends me{constructor(){super(...arguments),this.id=Pu++}update(){if(!this.node.presenceContext)return;const{isPresent:t,onExitComplete:i}=this.node.presenceContext,{isPresent:s}=this.node.prevPresenceContext||{};if(!this.node.animationState||t===s)return;const a=this.node.animationState.setActive("exit",!t);i&&!t&&a.then(()=>{i(this.id)})}mount(){const{register:t,onExitComplete:i}=this.node.presenceContext||{};i&&i(this.id),t&&(this.unmount=t(this.id))}unmount(){}}const Cu={animation:{Feature:Tu},exit:{Feature:Nu}};function it(e){return{point:{x:e.pageX,y:e.pageY}}}const Au=e=>t=>sn(t)&&e(t,it(t));function $e(e,t,i,s){return Je(e,t,Au(i),s)}const Lo=({current:e})=>e?e.ownerDocument.defaultView:null,Ns=(e,t)=>Math.abs(e-t);function Mu(e,t){const i=Ns(e.x,t.x),s=Ns(e.y,t.y);return Math.sqrt(i**2+s**2)}const Cs=new Set(["auto","scroll"]);class Bo{constructor(t,i,{transformPagePoint:s,contextWindow:a=window,dragSnapToOrigin:r=!1,distanceThreshold:o=3,element:l}={}){if(this.startEvent=null,this.lastMoveEvent=null,this.lastMoveEventInfo=null,this.handlers={},this.contextWindow=window,this.scrollPositions=new Map,this.removeScrollListeners=null,this.onElementScroll=m=>{this.handleScroll(m.target)},this.onWindowScroll=()=>{this.handleScroll(window)},this.updatePoint=()=>{if(!(this.lastMoveEvent&&this.lastMoveEventInfo))return;const m=Gt(this.lastMoveEventInfo,this.history),g=this.startEvent!==null,x=Mu(m.offset,{x:0,y:0})>=this.distanceThreshold;if(!g&&!x)return;const{point:y}=m,{timestamp:v}=W;this.history.push({...y,timestamp:v});const{onStart:w,onMove:b}=this.handlers;g||(w&&w(this.lastMoveEvent,m),this.startEvent=this.lastMoveEvent),b&&b(this.lastMoveEvent,m)},this.handlePointerMove=(m,g)=>{this.lastMoveEvent=m,this.lastMoveEventInfo=Yt(g,this.transformPagePoint),M.update(this.updatePoint,!0)},this.handlePointerUp=(m,g)=>{this.end();const{onEnd:x,onSessionEnd:y,resumeAnimation:v}=this.handlers;if((this.dragSnapToOrigin||!this.startEvent)&&v&&v(),!(this.lastMoveEvent&&this.lastMoveEventInfo))return;const w=Gt(m.type==="pointercancel"?this.lastMoveEventInfo:Yt(g,this.transformPagePoint),this.history);this.startEvent&&x&&x(m,w),y&&y(m,w)},!sn(t))return;this.dragSnapToOrigin=r,this.handlers=i,this.transformPagePoint=s,this.distanceThreshold=o,this.contextWindow=a||window;const c=it(t),d=Yt(c,this.transformPagePoint),{point:h}=d,{timestamp:u}=W;this.history=[{...h,timestamp:u}];const{onSessionStart:p}=i;p&&p(t,Gt(d,this.history)),this.removeListeners=Qe($e(this.contextWindow,"pointermove",this.handlePointerMove),$e(this.contextWindow,"pointerup",this.handlePointerUp),$e(this.contextWindow,"pointercancel",this.handlePointerUp)),l&&this.startScrollTracking(l)}startScrollTracking(t){let i=t.parentElement;for(;i;){const s=getComputedStyle(i);(Cs.has(s.overflowX)||Cs.has(s.overflowY))&&this.scrollPositions.set(i,{x:i.scrollLeft,y:i.scrollTop}),i=i.parentElement}this.scrollPositions.set(window,{x:window.scrollX,y:window.scrollY}),window.addEventListener("scroll",this.onElementScroll,{capture:!0,passive:!0}),window.addEventListener("scroll",this.onWindowScroll,{passive:!0}),this.removeScrollListeners=()=>{window.removeEventListener("scroll",this.onElementScroll,{capture:!0}),window.removeEventListener("scroll",this.onWindowScroll)}}handleScroll(t){const i=this.scrollPositions.get(t);if(!i)return;const s=t===window,a=s?{x:window.scrollX,y:window.scrollY}:{x:t.scrollLeft,y:t.scrollTop},r={x:a.x-i.x,y:a.y-i.y};r.x===0&&r.y===0||(s?this.lastMoveEventInfo&&(this.lastMoveEventInfo.point.x+=r.x,this.lastMoveEventInfo.point.y+=r.y):this.history.length>0&&(this.history[0].x-=r.x,this.history[0].y-=r.y),this.scrollPositions.set(t,a),M.update(this.updatePoint,!0))}updateHandlers(t){this.handlers=t}end(){this.removeListeners&&this.removeListeners(),this.removeScrollListeners&&this.removeScrollListeners(),this.scrollPositions.clear(),he(this.updatePoint)}}function Yt(e,t){return t?{point:t(e.point)}:e}function As(e,t){return{x:e.x-t.x,y:e.y-t.y}}function Gt({point:e},t){return{point:e,delta:As(e,Oo(t)),offset:As(e,Du(t)),velocity:Eu(t,.1)}}function Du(e){return e[0]}function Oo(e){return e[e.length-1]}function Eu(e,t){if(e.length<2)return{x:0,y:0};let i=e.length-1,s=null;const a=Oo(e);for(;i>=0&&(s=e[i],!(a.timestamp-s.timestamp>ie(t)));)i--;if(!s)return{x:0,y:0};s===e[0]&&e.length>2&&a.timestamp-s.timestamp>ie(t)*2&&(s=e[1]);const r=X(a.timestamp-s.timestamp);if(r===0)return{x:0,y:0};const o={x:(a.x-s.x)/r,y:(a.y-s.y)/r};return o.x===1/0&&(o.x=0),o.y===1/0&&(o.y=0),o}function Ru(e,{min:t,max:i},s){return t!==void 0&&e<t?e=s?V(t,e,s.min):Math.max(e,t):i!==void 0&&e>i&&(e=s?V(i,e,s.max):Math.min(e,i)),e}function Ms(e,t,i){return{min:t!==void 0?e.min+t:void 0,max:i!==void 0?e.max+i-(e.max-e.min):void 0}}function Vu(e,{top:t,left:i,bottom:s,right:a}){return{x:Ms(e.x,i,a),y:Ms(e.y,t,s)}}function Ds(e,t){let i=t.min-e.min,s=t.max-e.max;return t.max-t.min<e.max-e.min&&([i,s]=[s,i]),{min:i,max:s}}function Iu(e,t){return{x:Ds(e.x,t.x),y:Ds(e.y,t.y)}}function Lu(e,t){let i=.5;const s=$(e),a=$(t);return a>s?i=Ge(t.min,t.max-s,e.min):s>a&&(i=Ge(e.min,e.max-a,t.min)),se(0,1,i)}function Bu(e,t){const i={};return t.min!==void 0&&(i.min=t.min-e.min),t.max!==void 0&&(i.max=t.max-e.min),i}const Si=.35;function Ou(e=Si){return e===!1?e=0:e===!0&&(e=Si),{x:Es(e,"left","right"),y:Es(e,"top","bottom")}}function Es(e,t,i){return{min:Rs(e,t),max:Rs(e,i)}}function Rs(e,t){return typeof e=="number"?e:e[t]||0}const zu=new WeakMap;class Fu{constructor(t){this.openDragLock=null,this.isDragging=!1,this.currentDirection=null,this.originPoint={x:0,y:0},this.constraints=!1,this.hasMutatedConstraints=!1,this.elastic=O(),this.latestPointerEvent=null,this.latestPanInfo=null,this.visualElement=t}start(t,{snapToCursor:i=!1,distanceThreshold:s}={}){const{presenceContext:a}=this.visualElement;if(a&&a.isPresent===!1)return;const r=u=>{i&&this.snapToCursor(it(u).point),this.stopAnimation()},o=(u,p)=>{const{drag:m,dragPropagation:g,onDragStart:x}=this.getProps();if(m&&!g&&(this.openDragLock&&this.openDragLock(),this.openDragLock=wd(m),!this.openDragLock))return;this.latestPointerEvent=u,this.latestPanInfo=p,this.isDragging=!0,this.currentDirection=null,this.resolveConstraints(),this.visualElement.projection&&(this.visualElement.projection.isAnimationBlocked=!0,this.visualElement.projection.target=void 0),te(v=>{let w=this.getAxisMotionValue(v).get()||0;if(ne.test(w)){const{projection:b}=this.visualElement;if(b&&b.layout){const j=b.layout.layoutBox[v];j&&(w=$(j)*(parseFloat(w)/100))}}this.originPoint[v]=w}),x&&M.update(()=>x(u,p),!1,!0),yi(this.visualElement,"transform");const{animationState:y}=this.visualElement;y&&y.setActive("whileDrag",!0)},l=(u,p)=>{this.latestPointerEvent=u,this.latestPanInfo=p;const{dragPropagation:m,dragDirectionLock:g,onDirectionLock:x,onDrag:y}=this.getProps();if(!m&&!this.openDragLock)return;const{offset:v}=p;if(g&&this.currentDirection===null){this.currentDirection=Wu(v),this.currentDirection!==null&&x&&x(this.currentDirection);return}this.updateAxis("x",p.point,v),this.updateAxis("y",p.point,v),this.visualElement.render(),y&&M.update(()=>y(u,p),!1,!0)},c=(u,p)=>{this.latestPointerEvent=u,this.latestPanInfo=p,this.stop(u,p),this.latestPointerEvent=null,this.latestPanInfo=null},d=()=>{const{dragSnapToOrigin:u}=this.getProps();(u||this.constraints)&&this.startAnimation({x:0,y:0})},{dragSnapToOrigin:h}=this.getProps();this.panSession=new Bo(t,{onSessionStart:r,onStart:o,onMove:l,onSessionEnd:c,resumeAnimation:d},{transformPagePoint:this.visualElement.getTransformPagePoint(),dragSnapToOrigin:h,distanceThreshold:s,contextWindow:Lo(this.visualElement),element:this.visualElement.current})}stop(t,i){const s=t||this.latestPointerEvent,a=i||this.latestPanInfo,r=this.isDragging;if(this.cancel(),!r||!a||!s)return;const{velocity:o}=a;this.startAnimation(o);const{onDragEnd:l}=this.getProps();l&&M.postRender(()=>l(s,a))}cancel(){this.isDragging=!1;const{projection:t,animationState:i}=this.visualElement;t&&(t.isAnimationBlocked=!1),this.endPanSession();const{dragPropagation:s}=this.getProps();!s&&this.openDragLock&&(this.openDragLock(),this.openDragLock=null),i&&i.setActive("whileDrag",!1)}endPanSession(){this.panSession&&this.panSession.end(),this.panSession=void 0}updateAxis(t,i,s){const{drag:a}=this.getProps();if(!s||!lt(t,a,this.currentDirection))return;const r=this.getAxisMotionValue(t);let o=this.originPoint[t]+s[t];this.constraints&&this.constraints[t]&&(o=Ru(o,this.constraints[t],this.elastic[t])),r.set(o)}resolveConstraints(){const{dragConstraints:t,dragElastic:i}=this.getProps(),s=this.visualElement.projection&&!this.visualElement.projection.layout?this.visualElement.projection.measure(!1):this.visualElement.projection?.layout,a=this.constraints;t&&Te(t)?this.constraints||(this.constraints=this.resolveRefConstraints()):t&&s?this.constraints=Vu(s.layoutBox,t):this.constraints=!1,this.elastic=Ou(i),a!==this.constraints&&!Te(t)&&s&&this.constraints&&!this.hasMutatedConstraints&&te(r=>{this.constraints!==!1&&this.getAxisMotionValue(r)&&(this.constraints[r]=Bu(s.layoutBox[r],this.constraints[r]))})}resolveRefConstraints(){const{dragConstraints:t,onMeasureDragConstraints:i}=this.getProps();if(!t||!Te(t))return!1;const s=t.current,{projection:a}=this.visualElement;if(!a||!a.layout)return!1;const r=Xd(s,a.root,this.visualElement.getTransformPagePoint());let o=Iu(a.layout.layoutBox,r);if(i){const l=i(Yd(o));this.hasMutatedConstraints=!!l,l&&(o=ao(l))}return o}startAnimation(t){const{drag:i,dragMomentum:s,dragElastic:a,dragTransition:r,dragSnapToOrigin:o,onDragTransitionEnd:l}=this.getProps(),c=this.constraints||{},d=te(h=>{if(!lt(h,i,this.currentDirection))return;let u=c&&c[h]||{};o&&(u={min:0,max:0});const p=a?200:1e6,m=a?40:1e7,g={type:"inertia",velocity:s?t[h]:0,bounceStiffness:p,bounceDamping:m,timeConstant:750,restDelta:1,restSpeed:10,...r,...u};return this.startAxisValueAnimation(h,g)});return Promise.all(d).then(l)}startAxisValueAnimation(t,i){const s=this.getAxisMotionValue(t);return yi(this.visualElement,t),s.start(Ji(t,s,0,i,this.visualElement,!1))}stopAnimation(){te(t=>this.getAxisMotionValue(t).stop())}getAxisMotionValue(t){const i=`_drag${t.toUpperCase()}`,s=this.visualElement.getProps(),a=s[i];return a||this.visualElement.getValue(t,(s.initial?s.initial[t]:void 0)||0)}snapToCursor(t){te(i=>{const{drag:s}=this.getProps();if(!lt(i,s,this.currentDirection))return;const{projection:a}=this.visualElement,r=this.getAxisMotionValue(i);if(a&&a.layout){const{min:o,max:l}=a.layout.layoutBox[i],c=r.get()||0;r.set(t[i]-V(o,l,.5)+c)}})}scalePositionWithinConstraints(){if(!this.visualElement.current)return;const{drag:t,dragConstraints:i}=this.getProps(),{projection:s}=this.visualElement;if(!Te(i)||!s||!this.constraints)return;this.stopAnimation();const a={x:0,y:0};te(o=>{const l=this.getAxisMotionValue(o);if(l&&this.constraints!==!1){const c=l.get();a[o]=Lu({min:c,max:c},this.constraints[o])}});const{transformTemplate:r}=this.visualElement.getProps();this.visualElement.current.style.transform=r?r({},""):"none",s.root&&s.root.updateScroll(),s.updateLayout(),this.constraints=!1,this.resolveConstraints(),te(o=>{if(!lt(o,t,null))return;const l=this.getAxisMotionValue(o),{min:c,max:d}=this.constraints[o];l.set(V(c,d,a[o]))}),this.visualElement.render()}addListeners(){if(!this.visualElement.current)return;zu.set(this.visualElement,this);const t=this.visualElement.current,i=$e(t,"pointerdown",d=>{const{drag:h,dragListener:u=!0}=this.getProps(),p=d.target,m=p!==t&&Pd(p);h&&u&&!m&&this.start(d)});let s;const a=()=>{const{dragConstraints:d}=this.getProps();Te(d)&&d.current&&(this.constraints=this.resolveRefConstraints(),s||(s=Hu(t,d.current,()=>this.scalePositionWithinConstraints())))},{projection:r}=this.visualElement,o=r.addEventListener("measure",a);r&&!r.layout&&(r.root&&r.root.updateScroll(),r.updateLayout()),M.read(a);const l=Je(window,"resize",()=>this.scalePositionWithinConstraints()),c=r.addEventListener("didUpdate",(({delta:d,hasLayoutChanged:h})=>{this.isDragging&&h&&(te(u=>{const p=this.getAxisMotionValue(u);p&&(this.originPoint[u]+=d[u].translate,p.set(p.get()+d[u].translate))}),this.visualElement.render())}));return()=>{l(),i(),o(),c&&c(),s&&s()}}getProps(){const t=this.visualElement.getProps(),{drag:i=!1,dragDirectionLock:s=!1,dragPropagation:a=!1,dragConstraints:r=!1,dragElastic:o=Si,dragMomentum:l=!0}=t;return{...t,drag:i,dragDirectionLock:s,dragPropagation:a,dragConstraints:r,dragElastic:o,dragMomentum:l}}}function Vs(e){let t=!0;return()=>{if(t){t=!1;return}e()}}function Hu(e,t,i){const s=qn(e,Vs(i)),a=qn(t,Vs(i));return()=>{s(),a()}}function lt(e,t,i){return(t===!0||t===e)&&(i===null||i===e)}function Wu(e,t=10){let i=null;return Math.abs(e.y)>t?i="y":Math.abs(e.x)>t&&(i="x"),i}class qu extends me{constructor(t){super(t),this.removeGroupControls=Z,this.removeListeners=Z,this.controls=new Fu(t)}mount(){const{dragControls:t}=this.node.getProps();t&&(this.removeGroupControls=t.subscribe(this.controls)),this.removeListeners=this.controls.addListeners()||Z}update(){const{dragControls:t}=this.node.getProps(),{dragControls:i}=this.node.prevProps||{};t!==i&&(this.removeGroupControls(),t&&(this.removeGroupControls=t.subscribe(this.controls)))}unmount(){this.removeGroupControls(),this.removeListeners(),this.controls.isDragging||this.controls.endPanSession()}}const Kt=e=>(t,i)=>{e&&M.update(()=>e(t,i),!1,!0)};class Uu extends me{constructor(){super(...arguments),this.removePointerDownListener=Z}onPointerDown(t){this.session=new Bo(t,this.createPanHandlers(),{transformPagePoint:this.node.getTransformPagePoint(),contextWindow:Lo(this.node)})}createPanHandlers(){const{onPanSessionStart:t,onPanStart:i,onPan:s,onPanEnd:a}=this.node.getProps();return{onSessionStart:Kt(t),onStart:Kt(i),onMove:Kt(s),onEnd:(r,o)=>{delete this.session,a&&M.postRender(()=>a(r,o))}}}mount(){this.removePointerDownListener=$e(this.node.current,"pointerdown",t=>this.onPointerDown(t))}update(){this.session&&this.session.updateHandlers(this.createPanHandlers())}unmount(){this.removePointerDownListener(),this.session&&this.session.end()}}let Xt=!1;class $u extends f.Component{componentDidMount(){const{visualElement:t,layoutGroup:i,switchLayoutGroup:s,layoutId:a}=this.props,{projection:r}=t;r&&(i.group&&i.group.add(r),s&&s.register&&a&&s.register(r),Xt&&r.root.didUpdate(),r.addEventListener("animationComplete",()=>{this.safeToRemove()}),r.setOptions({...r.options,layoutDependency:this.props.layoutDependency,onExitComplete:()=>this.safeToRemove()})),gt.hasEverUpdated=!0}getSnapshotBeforeUpdate(t){const{layoutDependency:i,visualElement:s,drag:a,isPresent:r}=this.props,{projection:o}=s;return o&&(o.isPresent=r,t.layoutDependency!==i&&o.setOptions({...o.options,layoutDependency:i}),Xt=!0,a||t.layoutDependency!==i||i===void 0||t.isPresent!==r?o.willUpdate():this.safeToRemove(),t.isPresent!==r&&(r?o.promote():o.relegate()||M.postRender(()=>{const l=o.getStack();(!l||!l.members.length)&&this.safeToRemove()}))),null}componentDidUpdate(){const{projection:t}=this.props.visualElement;t&&(t.root.didUpdate(),nn.postRender(()=>{!t.currentAnimation&&t.isLead()&&this.safeToRemove()}))}componentWillUnmount(){const{visualElement:t,layoutGroup:i,switchLayoutGroup:s}=this.props,{projection:a}=t;Xt=!0,a&&(a.scheduleCheckAfterUnmount(),i&&i.group&&i.group.remove(a),s&&s.deregister&&s.deregister(a))}safeToRemove(){const{safeToRemove:t}=this.props;t&&t()}render(){return null}}function zo(e){const[t,i]=Qh(),s=f.useContext(na);return n.jsx($u,{...e,layoutGroup:s,switchLayoutGroup:f.useContext(Vo),isPresent:t,safeToRemove:i})}const Yu={pan:{Feature:Uu},drag:{Feature:qu,ProjectionNode:Po,MeasureLayout:zo}};function Is(e,t,i){const{props:s}=e;e.animationState&&s.whileHover&&e.animationState.setActive("whileHover",i==="Start");const a="onHover"+i,r=s[a];r&&M.postRender(()=>r(t,it(t)))}class Gu extends me{mount(){const{current:t}=this.node;t&&(this.unmount=_d(t,(i,s)=>(Is(this.node,s,"Start"),a=>Is(this.node,a,"End"))))}unmount(){}}class Ku extends me{constructor(){super(...arguments),this.isActive=!1}onFocus(){let t=!1;try{t=this.node.current.matches(":focus-visible")}catch{t=!0}!t||!this.node.animationState||(this.node.animationState.setActive("whileFocus",!0),this.isActive=!0)}onBlur(){!this.isActive||!this.node.animationState||(this.node.animationState.setActive("whileFocus",!1),this.isActive=!1)}mount(){this.unmount=Qe(Je(this.node.current,"focus",()=>this.onFocus()),Je(this.node.current,"blur",()=>this.onBlur()))}unmount(){}}function Ls(e,t,i){const{props:s}=e;if(e.current instanceof HTMLButtonElement&&e.current.disabled)return;e.animationState&&s.whileTap&&e.animationState.setActive("whileTap",i==="Start");const a="onTap"+(i==="End"?"":i),r=s[a];r&&M.postRender(()=>r(t,it(t)))}class Xu extends me{mount(){const{current:t}=this.node;if(!t)return;const{globalTapTarget:i,propagate:s}=this.node.props;this.unmount=Cd(t,(a,r)=>(Ls(this.node,r,"Start"),(o,{success:l})=>Ls(this.node,o,l?"End":"Cancel")),{useGlobalTarget:i,stopPropagation:s?.tap===!1})}unmount(){}}const Ti=new WeakMap,Zt=new WeakMap,Zu=e=>{const t=Ti.get(e.target);t&&t(e)},Ju=e=>{e.forEach(Zu)};function Qu({root:e,...t}){const i=e||document;Zt.has(i)||Zt.set(i,{});const s=Zt.get(i),a=JSON.stringify(t);return s[a]||(s[a]=new IntersectionObserver(Ju,{root:e,...t})),s[a]}function ep(e,t,i){const s=Qu(t);return Ti.set(e,i),s.observe(e),()=>{Ti.delete(e),s.unobserve(e)}}const tp={some:0,all:1};class ip extends me{constructor(){super(...arguments),this.hasEnteredView=!1,this.isInView=!1}startObserver(){this.unmount();const{viewport:t={}}=this.node.getProps(),{root:i,margin:s,amount:a="some",once:r}=t,o={root:i?i.current:void 0,rootMargin:s,threshold:typeof a=="number"?a:tp[a]},l=c=>{const{isIntersecting:d}=c;if(this.isInView===d||(this.isInView=d,r&&!d&&this.hasEnteredView))return;d&&(this.hasEnteredView=!0),this.node.animationState&&this.node.animationState.setActive("whileInView",d);const{onViewportEnter:h,onViewportLeave:u}=this.node.getProps(),p=d?h:u;p&&p(c)};return ep(this.node.current,o,l)}mount(){this.startObserver()}update(){if(typeof IntersectionObserver>"u")return;const{props:t,prevProps:i}=this.node;["amount","margin","root"].some(np(t,i))&&this.startObserver()}unmount(){}}function np({viewport:e={}},{viewport:t={}}={}){return i=>e[i]!==t[i]}const sp={inView:{Feature:ip},tap:{Feature:Xu},focus:{Feature:Ku},hover:{Feature:Gu}},ap={layout:{ProjectionNode:Po,MeasureLayout:zo}},op={...Cu,...sp,...Yu,...ap},Fo=ku(op,Su),Ho=f.createContext(null);function rp({children:e}){const[t,i]=f.useState(null),[s,a]=f.useState(!0);return f.useEffect(()=>{{console.error("VITE_API_URL is not defined"),a(!1);return}},[void 0]),n.jsx(Ho.Provider,{value:{settings:t,loading:s},children:e})}function lp(){const e=f.useContext(Ho);if(!e)throw new Error("useSettings must be used within SettingsProvider");return e}const cp=`
  .contact-channels {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    border-bottom: 1px solid var(--dh-line);
  }

  @media (min-width: 900px) {
    .contact-channels { grid-template-columns: minmax(0, 1.35fr) minmax(0, 0.9fr) minmax(0, 1.15fr); }
    .contact-info-card + .contact-info-card { border-left: 1px solid var(--dh-line); }
  }

  .contact-info-card {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 6px 16px;
    padding: clamp(28px, 4vw, 44px) clamp(0px, 3vw, 40px) clamp(28px, 4vw, 44px) 0;
    color: var(--dh-ink);
    text-decoration: none;
  }

  @media (min-width: 900px) {
    .contact-info-card + .contact-info-card { padding-left: clamp(24px, 3vw, 40px); }
  }

  @media (max-width: 899px) {
    .contact-info-card + .contact-info-card { border-top: 1px solid var(--dh-line); }
  }

  .contact-info-label {
    margin: 0 0 6px;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--dh-dove);
  }

  .contact-info-value {
    margin: 0;
    font-size: clamp(1.05rem, 0.98rem + 0.3vw, 1.22rem);
    font-weight: 600;
    line-height: 1.4;
    letter-spacing: -0.012em;
    color: var(--dh-ink);
    overflow-wrap: break-word;
    transition: color 0.2s;
  }

  .contact-info-arrow { align-self: end; color: var(--dh-muted); transition: color 0.2s, transform 0.25s var(--dh-ease); }
  .contact-info-card:hover .contact-info-value { color: var(--dh-brand); }
  .contact-info-card:hover .contact-info-arrow { color: var(--dh-brand); transform: translateX(3px); }

  .contact-form-section { background: var(--dh-paper); }

  .contact-form-card {
    display: grid;
    gap: 18px;
    max-width: 760px;
    margin: 0 auto;
    padding: clamp(24px, 4vw, 48px);
    border: 1px solid var(--dh-line);
    border-radius: var(--dh-radius-lg);
    background: #fff;
  }

  .contact-captcha {
    display: grid;
    gap: 10px;
    padding: 16px;
    border: 1px solid var(--dh-line);
    border-radius: var(--dh-radius);
    background: var(--dh-paper);
  }

  .contact-captcha-label {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    font-weight: 600;
    color: var(--dh-ink);
  }

  .contact-captcha-label svg { color: var(--dh-brand); }
`;function dp(){const{settings:e}=lp(),t=e?.email||"careteam@dovehealthservices.com",i=e?.phone||" +1 (410) 988-2335",s=e?.address||"2101 St Paul St, 1st Fl Baltimore MD 21218",a=e?.mapLink||`https://maps.google.com/?q=${encodeURIComponent(s)}`,r=`tel:${i.replace(/[^0-9+]/g,"")}`,[o,l]=f.useState({firstName:"",lastName:"",email:"",phone:"",message:""}),[c,d]=f.useState(!1),[h,u]=f.useState(!1),[p,m]=f.useState(""),[g,x]=f.useState(0),[y,v]=f.useState(0),[w,b]=f.useState(""),[j,k]=f.useState(!1);f.useEffect(()=>{T()},[]);const T=()=>{x(Math.floor(Math.random()*9)+1),v(Math.floor(Math.random()*9)+1),b(""),k(!1)};f.useEffect(()=>{k(Number(w)===g+y)},[w,g,y]);function N(C){l({...o,[C.target.name]:C.target.value})}async function S(C){if(C.preventDefault(),!j||c)return;d(!0),m(""),u(!1);const R="https://dovehealthservices.onrender.com";try{if(!(await fetch(`${R}/api/contact`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(o)})).ok)throw new Error("Failed");u(!0),l({firstName:"",lastName:"",email:"",phone:"",message:""}),T()}catch{m("Something went wrong.")}finally{d(!1)}}return n.jsxs("main",{className:"contact-page",children:[n.jsx("style",{children:cp}),n.jsx(pe,{eyebrow:"Dove Health",title:n.jsxs(n.Fragment,{children:["Get In ",n.jsx("em",{children:"Touch"})," With Us"]}),children:"We're here to support your healthcare needs with compassion and professional care."}),n.jsx("section",{children:n.jsx("div",{className:"dh-container",children:n.jsx("div",{className:"contact-channels","data-reveal":!0,children:[{icon:Pi,label:"Email",value:t,link:`mailto:${t}`},{icon:ke,label:"Phone",value:i,link:r},{icon:Ni,label:"Location",value:s,link:a}].map((C,R)=>n.jsxs("a",{href:C.link,target:R===2?"_blank":void 0,rel:"noopener noreferrer",className:"contact-info-card",children:[n.jsxs("div",{className:"contact-info-text",children:[n.jsx("p",{className:"contact-info-label",children:C.label}),n.jsx("p",{className:"contact-info-value",children:C.value})]}),n.jsx("span",{className:"contact-info-arrow","aria-hidden":"true",children:n.jsx(Y,{})})]},R))})})}),n.jsx("section",{className:"dh-section dh-section--tight contact-form-section",children:n.jsx("div",{className:"dh-container",children:n.jsxs(Fo.div,{initial:{opacity:0,y:20},animate:{opacity:1,y:0},className:"contact-form-card",children:[h&&n.jsxs("div",{className:"dh-alert dh-alert--success",children:[n.jsx(nr,{size:18}),"Message sent successfully."]}),p&&n.jsx("div",{className:"dh-alert dh-alert--error",children:p}),n.jsxs("form",{onSubmit:S,className:"dh-form",children:[n.jsxs("div",{className:"dh-form-row",children:[n.jsx("input",{name:"firstName","aria-label":"First Name",placeholder:"First Name",required:!0,onChange:N,value:o.firstName,className:"dh-input"}),n.jsx("input",{name:"lastName","aria-label":"Last Name",placeholder:"Last Name",required:!0,onChange:N,value:o.lastName,className:"dh-input"})]}),n.jsx("input",{name:"email","aria-label":"Email",type:"email",placeholder:"Email",required:!0,onChange:N,value:o.email,className:"dh-input"}),n.jsx("input",{name:"phone","aria-label":"Phone",placeholder:"Phone",required:!0,onChange:N,value:o.phone,className:"dh-input"}),n.jsx("textarea",{name:"message","aria-label":"Message",rows:"4",placeholder:"Message",required:!0,onChange:N,value:o.message,className:"dh-input",style:{resize:"none"}}),n.jsxs("div",{className:"contact-captcha",children:[n.jsxs("div",{className:"contact-captcha-label",children:[n.jsx(At,{size:16}),"Security Check: ",g," + ",y]}),n.jsx("input",{value:w,onChange:C=>b(C.target.value),className:"dh-input",placeholder:"Your answer","aria-label":"Your answer"})]}),n.jsxs("button",{disabled:!j||c,className:"dh-btn dh-btn--primary dh-btn--block",children:[c?"Sending...":"Send Message",n.jsx(Ci,{size:18})]})]})]})})})]})}const hp=`
  .faq-page { background: linear-gradient(to right, var(--dh-paper) 0 50%, #fff 50% 100%); }

  .faq-layout { align-items: start; }

  .faq-aside {
    position: sticky;
    top: calc(var(--dh-header-h) + 40px);
    padding-block: clamp(48px, 7vw, 104px);
  }

  .faq-aside .dh-lead { margin-top: 24px; max-width: 40ch; }

  .faq-help {
    margin-top: clamp(40px, 6vw, 72px);
    padding-top: 28px;
    border-top: 1px solid var(--dh-line-strong);
  }

  .faq-help h2 { margin: 0; font-size: 1.25rem; font-weight: 600; letter-spacing: -0.015em; color: var(--dh-ink); }
  .faq-help p { margin: 8px 0 22px; font-size: 15.5px; line-height: 1.6; color: var(--dh-ink-2); }
  .faq-help__actions { display: flex; flex-wrap: wrap; gap: 10px; }

  .faq-main { padding-block: clamp(32px, 7vw, 104px); }

  .faq-list { border-top: 1px solid var(--dh-ink); }

  .faq-item { border-bottom: 1px solid var(--dh-line-strong); }

  .faq-item summary {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 24px;
    padding: 26px 0;
    font-size: clamp(1.05rem, 1rem + 0.25vw, 1.18rem);
    font-weight: 600;
    line-height: 1.45;
    letter-spacing: -0.012em;
    color: var(--dh-ink);
    list-style: none;
    cursor: pointer;
    transition: color 0.2s;
  }

  .faq-item summary::-webkit-details-marker { display: none; }
  .faq-item summary:hover { color: var(--dh-brand); }

  .faq-arrow {
    flex-shrink: 0;
    width: 30px;
    height: 30px;
    display: grid;
    place-items: center;
    border: 1px solid var(--dh-line-strong);
    border-radius: 50%;
    color: var(--dh-ink);
    transition: transform 0.3s var(--dh-ease), background-color 0.2s, color 0.2s, border-color 0.2s;
  }

  .faq-item[open] .faq-arrow { transform: rotate(45deg); background: var(--dh-ink); border-color: var(--dh-ink); color: #fff; }

  .faq-answer { padding: 0 54px 28px 0; animation: faq-open 0.3s var(--dh-ease); }
  .faq-answer p { margin: 0; max-width: 62ch; font-size: 16.5px; line-height: 1.75; color: var(--dh-ink-2); }

  @keyframes faq-open {
    from { opacity: 0; transform: translateY(-4px); }
    to { opacity: 1; transform: none; }
  }

  @media (max-width: 959px) {
    .faq-page { background: #fff; }
    .faq-aside { position: static; padding-bottom: 40px; margin-inline: calc(var(--dh-gutter) * -1); padding-inline: var(--dh-gutter); background: var(--dh-paper); border-bottom: 1px solid var(--dh-line); }
    .faq-answer { padding-right: 0; }
  }
`;function up(){return n.jsxs(Fo.section,{initial:{opacity:0,y:30},animate:{opacity:1,y:0},transition:{duration:.6},className:"faq-page",children:[n.jsx("style",{children:hp}),n.jsxs("div",{className:"dh-container dh-grid faq-layout",children:[n.jsxs("div",{className:"dh-col-5 faq-aside",children:[n.jsx("p",{className:"dh-kicker",children:"Dove Health Support"}),n.jsxs("h1",{className:"dh-h1",children:["Frequently asked ",n.jsx("span",{className:"dh-em",children:"questions"})]}),n.jsx("p",{className:"dh-lead",children:"Find answers about our outpatient programs, appointments, and what to expect from care at Dove Health."}),n.jsxs("div",{className:"faq-help",children:[n.jsx("h2",{children:"Still have questions?"}),n.jsx("p",{children:"Our care team is ready to help you find the right next step."}),n.jsxs("div",{className:"faq-help__actions",children:[n.jsxs(z,{to:"/contact-us",className:"dh-btn dh-btn--primary",children:["Contact us",n.jsx(Y,{})]}),n.jsx(z,{to:"/book-appointment",className:"dh-btn dh-btn--secondary",children:"Book an appointment"})]})]})]}),n.jsx("div",{className:"dh-col-6 dh-col-start-7 faq-main",children:n.jsx("div",{className:"faq-list",children:Ws.map((e,t)=>n.jsxs("details",{className:"faq-item",children:[n.jsxs("summary",{children:[e.q,n.jsx("span",{className:"faq-arrow","aria-hidden":"true",children:n.jsx(sr,{size:16})})]}),n.jsx("div",{className:"faq-answer",children:n.jsx("p",{children:e.a})})]},t))})})]})]})}const pp="/assets/recovery-gpEm95wG.webp";function nt({title:e,text:t,children:i,tone:s="night"}){return n.jsxs("section",{className:`dh-next${s==="paper"?" dh-next--paper":""}`,children:[n.jsx("span",{className:"dh-dove-mark dh-next__mark","aria-hidden":"true"}),n.jsx("div",{className:"dh-container",children:n.jsxs("div",{className:"dh-next__grid","data-reveal":!0,children:[n.jsxs("div",{children:[n.jsx("h2",{className:"dh-next__title",children:e}),t&&n.jsx("p",{className:"dh-next__text",children:t})]}),n.jsx("div",{className:"dh-next__actions",children:i})]})})]})}const mp=`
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
`;function fp(){return n.jsxs("div",{className:"treatment-page",children:[n.jsx("style",{children:mp}),n.jsx(pe,{breadcrumb:"Dove Health > Treatment & recovery",title:"Treatment & recovery",image:{src:pp,alt:"Mental health recovery support",ratio:"4 / 3",focus:"62% 40%"}}),n.jsx("section",{className:"dh-section treatment-intro",children:n.jsxs("div",{className:"dh-container dh-grid",children:[n.jsx("div",{className:"dh-col-5 treatment-intro__title","data-reveal":!0,children:n.jsx("h2",{className:"dh-h2",children:"Welcome to Dove Health"})}),n.jsxs("div",{className:"dh-prose dh-col-7","data-reveal":!0,style:{"--dh-reveal-delay":"80ms"},children:[n.jsx("p",{children:"At Dove Health, we specialize in providing treatment and recovery support for individuals living with serious mental health conditions including schizophrenia, schizoaffective disorder, bipolar I disorder, and other behavioral health challenges."}),n.jsx("p",{children:"Our comprehensive outpatient programs are designed to help individuals manage symptoms, build independence, improve daily functioning, and achieve long-term emotional stability."}),n.jsx("p",{children:"We also provide support, education, and guidance for families and caregivers, recognizing their essential role in helping loved ones succeed in recovery."})]})]})}),n.jsx("section",{className:"dh-section dh-section--paper",children:n.jsxs("div",{className:"dh-container",children:[n.jsx("h2",{className:"dh-h2 treatment-plan__head","data-reveal":!0,children:"Creating a personalized recovery plan"}),n.jsxs("div",{className:"treatment-plan__path",children:[n.jsx("span",{className:"treatment-plan__line","data-reveal":"rule","aria-hidden":"true"}),n.jsxs("ol",{className:"treatment-plan__cols",children:[n.jsxs("li",{"data-reveal":!0,children:[n.jsx("span",{className:"treatment-plan__step","aria-hidden":"true",children:"01"}),n.jsx("p",{children:"Every client receives an individualized treatment and recovery plan tailored to their specific needs, personal strengths, and life goals."})]}),n.jsxs("li",{"data-reveal":!0,style:{"--dh-reveal-delay":"80ms"},children:[n.jsx("span",{className:"treatment-plan__step","aria-hidden":"true",children:"02"}),n.jsx("p",{children:"Our licensed mental health professionals work collaboratively with clients to improve coping skills, emotional wellness, and daily functioning."})]}),n.jsxs("li",{"data-reveal":!0,style:{"--dh-reveal-delay":"160ms"},children:[n.jsx("span",{className:"treatment-plan__step","aria-hidden":"true",children:"03"}),n.jsx("p",{children:"Through our Psychiatric Rehabilitation Program (PRP) and Outpatient Mental Health Clinic (OMHC), we provide structured support to help individuals live independently and confidently."})]})]})]})]})}),n.jsx("section",{className:"dh-section",children:n.jsxs("div",{className:"dh-container dh-grid",children:[n.jsx("div",{className:"dh-col-5 treatment-recovery__head","data-reveal":!0,children:n.jsx("h2",{className:"dh-h2",children:"Understanding mental health recovery"})}),n.jsxs("ul",{className:"dh-col-7 treatment-recovery__list","data-reveal":!0,style:{"--dh-reveal-delay":"80ms"},children:[n.jsx("li",{children:"Mental health recovery is an ongoing journey of healing, personal growth, and improved quality of life."}),n.jsx("li",{children:"Recovery focuses on helping individuals develop independence, strengthen relationships, and achieve meaningful life goals."}),n.jsx("li",{children:"With the right treatment, professional support, and dedication, individuals can successfully manage their mental health condition."}),n.jsx("li",{children:"Dove Health is committed to helping every individual achieve a healthier, stable, and fulfilling future."})]})]})}),n.jsx(nt,{title:"Start your recovery journey today",text:"Contact Dove Health to learn how our programs can help you or your loved one achieve recovery and wellness.",children:n.jsxs(z,{to:"/contact-us",className:"dh-btn dh-btn--light",children:["Contact Dove Health",n.jsx(Y,{})]})})]})}const gp=`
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
`,Bs={name:"",email:"",phone:"",service:"",date:"",time:"",message:""},vp={name:"Full name",email:"Email address",phone:"Phone number",service:"Service",date:"Preferred date",time:"Preferred time",message:"Additional notes"};function yp(){const e="https://dovehealthservices.onrender.com",[t,i]=f.useState(Bs),[s,a]=f.useState({}),[r,o]=f.useState({}),[l,c]=f.useState(!1),[d,h]=f.useState(!1),[u,p]=f.useState(""),[m,g]=f.useState(null),x=f.useRef(null),[y,v]=f.useState(!1),[w,b]=f.useState(""),[j,k]=f.useState(""),[T,N]=f.useState(""),S=ta(e,"book"),C=f.useRef(bt()),R=f.useRef(!1),G=f.useMemo(()=>Js(),[]);function oe(P){const{name:E,value:F}=P.target,ee={...t,[E]:F};i(ee),(r[E]||l)&&a(Oe=>({...Oe,[E]:xt(E,ee)}))}function fe(P){const{name:E}=P.target;o(F=>({...F,[E]:!0})),(t[E]||l)&&a(F=>({...F,[E]:xt(E,t)}))}function Be(P){const E=si.find(F=>P[F]);E&&document.getElementById(`book-${E}`)?.focus()}async function st(P){if(P.preventDefault(),R.current)return;c(!0),p("");const E=al(t);if(a(E),Object.keys(E).length)return Be(E);if(!y){b("Please answer the security question.");return}b(""),R.current=!0,h(!0);try{const F=await fetch(`${e}/api/appointment`,{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({...yt(t),idempotencyKey:C.current,formToken:S.token||void 0,captchaAnswer:j,[wt]:T})}),ee=await F.json().catch(()=>null);if(F.status===400&&ee?.errors){const Oe=Object.fromEntries(Object.entries(ee.errors).filter(([Wo])=>si.includes(Wo)));a(Oe),p(Object.keys(Oe).length?"":ee.message||"Please check the form and try again."),Be(Oe);return}if(!F.ok||!ee?.ok)throw new Error(ee?.message||"We couldn't send your request. Please check your connection and try again.");g({...yt(t),reference:ee.reference,emailStatus:ee.confirmationEmail}),i(Bs),a({}),o({}),c(!1),C.current=bt(),x.current?.regenerate(),v(!1),window.scrollTo({top:0,behavior:"smooth"})}catch(F){p(F.message&&F.message!=="Failed to fetch"?F.message:"We couldn't reach our server. Please check your connection and try again — your details are still here.")}finally{R.current=!1,h(!1)}}const re=P=>({id:`book-${P}`,name:P,value:t[P],onChange:oe,onBlur:fe,"aria-invalid":s[P]?"true":void 0,"aria-describedby":s[P]?`book-${P}-err`:void 0,className:"dh-input"}),D=(P,E=!0)=>n.jsxs("label",{className:"dh-label",htmlFor:`book-${P}`,children:[vp[P],E?n.jsx("span",{className:"book-req","aria-hidden":"true",children:" *"}):n.jsx("span",{className:"book-opt",children:"(optional)"})]}),L=P=>s[P]?n.jsxs("p",{id:`book-${P}-err`,className:"book-err",role:"alert",children:[n.jsx(ct,{size:14,"aria-hidden":"true"}),s[P]]}):null;return n.jsxs("div",{className:"book-page",children:[n.jsx("style",{children:gp}),n.jsx(pe,{breadcrumb:"Dove Health > Book Appointment",title:"Book an Appointment"}),n.jsx("section",{className:"dh-section dh-section--paper",children:n.jsxs("div",{className:"dh-container dh-grid book-grid",children:[n.jsxs("div",{className:"dh-col-5 book-left","data-reveal":!0,children:[n.jsx("h2",{className:"dh-h2",children:"Schedule Your Mental Health Consultation"}),n.jsxs("div",{className:"dh-prose book-left__text",children:[n.jsx("p",{children:"Take the first step toward recovery and emotional well-being."}),n.jsx("p",{children:"Complete the form and our team will contact you shortly."})]})]}),n.jsx("div",{className:"dh-col-7 book-form-card","data-reveal":!0,style:{"--dh-reveal-delay":"120ms"},children:m?n.jsxs("div",{className:"book-done",role:"status","aria-live":"polite",children:[n.jsx("span",{className:"book-done__icon","aria-hidden":"true",children:n.jsx(Ai,{size:28})}),n.jsx("h3",{className:"dh-h3",children:"Thank you — your request has been received"}),n.jsx("p",{children:"Our team will review your request and contact you about the next steps. This is a request, not yet a confirmed appointment."}),n.jsxs("dl",{children:[n.jsxs("div",{children:[n.jsx("dt",{children:"Reference"}),n.jsx("dd",{children:m.reference})]}),n.jsxs("div",{children:[n.jsx("dt",{children:"Service"}),n.jsx("dd",{children:m.service})]}),n.jsxs("div",{children:[n.jsx("dt",{children:"Preferred date"}),n.jsx("dd",{children:ol(m.date)})]}),n.jsxs("div",{children:[n.jsx("dt",{children:"Preferred time"}),n.jsx("dd",{children:ni.find(P=>P.value===m.time)?.label||"No preference"})]})]}),n.jsxs("p",{children:[m.emailStatus==="sent"?n.jsxs(n.Fragment,{children:["We've sent a confirmation to ",n.jsx("strong",{children:m.email}),"."]}):m.emailStatus==="failed"||m.emailStatus==="pending"?n.jsx(n.Fragment,{children:"We couldn't send a confirmation email just now, but your request is saved and our team will be in touch."}):n.jsx(n.Fragment,{children:"Your request is saved and our team will be in touch."})," ","Questions? Call ",n.jsx("a",{href:"tel:+14109882335",children:"+1 (410) 988-2335"}),"."]}),n.jsx("div",{children:n.jsx("button",{type:"button",className:"dh-btn dh-btn--secondary",onClick:()=>g(null),children:"Make another request"})})]}):n.jsxs(n.Fragment,{children:[n.jsx("h3",{className:"dh-h3 book-form-card__title",children:"Appointment Request Form"}),n.jsxs("p",{className:"book-note",children:["Fields marked ",n.jsx("span",{className:"book-req",children:"*"})," are required."]}),u&&n.jsxs("div",{className:"dh-alert dh-alert--error",role:"alert",children:[n.jsx(ct,{size:18,"aria-hidden":"true"}),n.jsx("span",{children:u})]}),n.jsxs("form",{onSubmit:st,className:"dh-form book-form",noValidate:!0,children:[n.jsxs("div",{className:"dh-field",children:[D("name"),n.jsx("input",{...re("name"),type:"text",autoComplete:"name",maxLength:100,placeholder:"Full Name",required:!0}),L("name")]}),n.jsxs("div",{className:"dh-form-row",children:[n.jsxs("div",{className:"dh-field",children:[D("email"),n.jsx("input",{...re("email"),type:"email",autoComplete:"email",inputMode:"email",maxLength:254,placeholder:"name@example.com",required:!0}),L("email")]}),n.jsxs("div",{className:"dh-field",children:[D("phone"),n.jsx("input",{...re("phone"),type:"tel",autoComplete:"tel",inputMode:"tel",maxLength:25,placeholder:"410-555-0123",required:!0}),L("phone")]})]}),n.jsxs("div",{className:"dh-field",children:[D("service"),n.jsxs("select",{...re("service"),required:!0,children:[n.jsx("option",{value:"",children:"Select a service"}),Xs.map(P=>n.jsx("option",{value:P,children:P},P))]}),L("service")]}),n.jsxs("div",{className:"dh-form-row",children:[n.jsxs("div",{className:"dh-field",children:[D("date"),n.jsx("input",{...re("date"),type:"date",min:G,max:Qs(G,365),required:!0}),L("date")]}),n.jsxs("div",{className:"dh-field",children:[D("time",!1),n.jsx("select",{...re("time"),children:ni.map(P=>n.jsx("option",{value:P.value,children:P.label},P.value))}),L("time")]})]}),n.jsxs("div",{className:"dh-field",children:[D("message",!1),n.jsx("textarea",{...re("message"),maxLength:2e3,placeholder:"Anything we should know (optional)"}),n.jsxs("p",{className:"book-count","aria-hidden":"true",children:[t.message.length," / 2000"]}),L("message")]}),n.jsxs("div",{style:ia,"aria-hidden":"true",children:[n.jsx("label",{htmlFor:"book-website",children:"Website"}),n.jsx("input",{id:"book-website",name:wt,type:"text",tabIndex:-1,autoComplete:"off",value:T,onChange:P=>N(P.target.value)})]}),n.jsx(Ei,{ref:x,serverChallenge:S.challenge,onRefresh:S.refresh,onAnswerChange:k,onValidChange:P=>{v(P),P&&b("")}}),w&&n.jsxs("p",{className:"book-err",role:"alert",children:[n.jsx(ct,{size:14,"aria-hidden":"true"}),w]}),n.jsx("button",{type:"submit",disabled:d,"aria-busy":d,className:"dh-btn dh-btn--primary dh-btn--block",children:d?"Submitting…":u?"Try again":"Submit Appointment Request"}),n.jsxs("p",{className:"book-hint",children:[n.jsx(ke,{size:12,"aria-hidden":"true",style:{verticalAlign:"-1px"}})," Prefer to talk? Call ",n.jsx("a",{href:"tel:+14109882335",children:"+1 (410) 988-2335"}),". In an emergency, call 911."]})]})]})})]})})]})}const xp=[{id:1,name:"Dr. Sarah Mitchell",role:"Clinical Director & Psychiatrist",specialty:"Adult Mental Health, Medication Management",qualifications:"MD, Board Certified in Psychiatry",experience:"15+ years clinical practice",bio:"Dr. Mitchell leads our clinical team with a patient-centered approach focused on evidence-based treatment. She specializes in medication management and comprehensive psychiatric evaluations.",image:"/assets/team/placeholder-doctor-1.jpg",expertise:["Depression & Anxiety Disorders","Bipolar Disorder Management","Trauma-Informed Care","Medication Optimization"]},{id:2,name:"Jessica Chen, LCSW",role:"Senior Therapist & Clinical Supervisor",specialty:"Individual & Family Therapy",qualifications:"MSW, Licensed Clinical Social Worker",experience:"12+ years clinical experience",bio:"Jessica brings compassion and expertise to every therapeutic relationship. She specializes in helping individuals and families navigate complex emotional challenges with evidence-based therapeutic techniques.",image:"/assets/team/placeholder-therapist-1.jpg",expertise:["Cognitive Behavioral Therapy (CBT)","Family Systems Therapy","Trauma Recovery","Life Transitions"]},{id:3,name:"Marcus Johnson, M.Ed",role:"Rehabilitation Specialist & Life Coach",specialty:"Skill Building & Independent Living",qualifications:"Master's in Education, Certified Recovery Specialist",experience:"10+ years recovery coaching",bio:"Marcus specializes in helping clients rebuild their lives through practical skill development. His strength-based approach has helped countless individuals achieve independence and personal growth.",image:"/assets/team/placeholder-specialist-1.jpg",expertise:["Life Skills Training","Employment Support","Goal Setting & Achievement","Behavioral Strategies"]},{id:4,name:"Dr. Angela Rodriguez",role:"Child & Adolescent Psychiatrist",specialty:"Youth Mental Health Development",qualifications:"MD, Board Certified Child & Adolescent Psychiatry",experience:"13+ years working with youth",bio:"Dr. Rodriguez specializes in understanding the unique mental health challenges faced by children and teenagers. She creates safe, engaging environments where young people can heal and grow.",image:"/assets/team/placeholder-doctor-2.jpg",expertise:["Child & Adolescent Assessment","School-Based Support","Behavioral Intervention","Family Guidance"]},{id:5,name:"David Thompson, LMHC",role:"Licensed Mental Health Counselor",specialty:"Crisis Intervention & Trauma",qualifications:"Master's in Counseling, Licensed MHC",experience:"9+ years crisis support",bio:"David is our crisis expert, trained to help clients in their most vulnerable moments. His calm, grounded presence provides stability when people need it most.",image:"/assets/team/placeholder-counselor-1.jpg",expertise:["Crisis Assessment","Trauma-Informed Therapy","Suicide Prevention","Safety Planning"]},{id:6,name:"Keisha Williams, M.A.",role:"Group Facilitator & Community Outreach",specialty:"Peer Support & Wellness Programs",qualifications:"Master's in Psychology, Peer Support Specialist",experience:"8+ years community mental health",bio:"Keisha creates inclusive group environments where clients find connection and mutual support. Her passion for community wellness drives our outreach and engagement programs.",image:"/assets/team/placeholder-facilitator-1.jpg",expertise:["Group Therapy Facilitation","Peer Support Programs","Community Education","Wellness Coaching"]}],Jt={title:"How We Approach Care",description:"At Dove Health, we believe that recovery is possible for everyone. Our approach is grounded in compassion, evidence-based practice, and a deep respect for each individual's unique journey.",principles:[{title:"Patient-Centered",description:"Your voice matters. We listen, respect your goals, and tailor treatment to your unique needs and preferences."},{title:"Evidence-Based",description:"We use proven therapeutic techniques and current research to guide our treatment decisions and outcomes."},{title:"Holistic Wellness",description:"We address the whole person—mental, physical, emotional, and social well-being—for comprehensive recovery."},{title:"Strength-Based",description:"We recognize and build upon your existing strengths, resilience, and capacity for growth and healing."},{title:"Culturally Responsive",description:"We honor and respect diverse backgrounds, experiences, and identities in all our care."},{title:"Long-Term Support",description:"Recovery is a journey. We're committed to supporting you through every phase of healing and growth."}]},bp=`
  .team-philosophy { align-items: start; }
  .team-philosophy .dh-lead { margin-top: 22px; }

  .team-principles { margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--dh-ink); }

  .team-principle {
    display: grid;
    grid-template-columns: 40px minmax(0, 1fr);
    gap: 4px 16px;
    padding: 24px 0;
    border-bottom: 1px solid var(--dh-line-strong);
  }

  .team-principle svg { grid-row: span 2; color: var(--dh-dove); margin-top: 2px; }
  .team-principle p { margin: 0; font-size: 16px; line-height: 1.65; color: var(--dh-ink-2); }

  .team-section-head { margin-bottom: clamp(40px, 5vw, 64px); align-items: end; }

  .team-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 56px clamp(24px, 3vw, 40px);
  }

  @media (min-width: 700px) { .team-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (min-width: 1100px) { .team-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }

  .team-portrait {
    position: relative;
    margin: 0 0 22px;
    aspect-ratio: 4 / 5;
    overflow: hidden;
    border-radius: var(--dh-radius-sm);
    background: var(--dh-paper-2);
  }

  .team-portrait img { display: block; width: 100%; height: 100%; object-fit: cover; }

  .team-portrait__monogram {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    background: var(--dh-night);
    font-size: clamp(3rem, 2rem + 3vw, 4.5rem);
    font-weight: 600;
    letter-spacing: -0.02em;
    color: #9fbad6;
  }

  .team-card-badge {
    position: absolute;
    left: 0;
    bottom: 0;
    padding: 8px 14px;
    background: #fff;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--dh-ink);
  }

  .team-card-name { font-size: 1.3rem; }

  .team-card-role { margin: 6px 0 0; font-size: 15px; font-weight: 500; color: var(--dh-brand); }

  .team-card-meta {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
    margin: 20px 0 0;
    padding: 18px 0;
    border-top: 1px solid var(--dh-line);
    border-bottom: 1px solid var(--dh-line);
  }

  .team-card-meta-label {
    margin: 0 0 3px;
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--dh-muted);
  }

  .team-card-meta-value { margin: 0; font-size: 14.5px; line-height: 1.5; color: var(--dh-ink); }

  .team-card-bio { margin: 18px 0; font-size: 15px; line-height: 1.7; color: var(--dh-ink-2); }

  .team-card-tags { display: flex; flex-wrap: wrap; gap: 6px; }

  .team-card-tag {
    padding: 5px 10px;
    border: 1px solid var(--dh-line-strong);
    border-radius: var(--dh-radius-sm);
    font-size: 12.5px;
    font-weight: 500;
    color: var(--dh-ink-2);
  }
`,wp=e=>e.split(",")[0].replace(/^(Dr\.?|Mr\.?|Ms\.?|Mrs\.?)\s+/i,"").split(/\s+/).filter(Boolean).map(t=>t[0]).slice(0,2).join("").toUpperCase();function jp({member:e}){const[t,i]=f.useState(!1);return n.jsxs("div",{className:"team-portrait",children:[t?n.jsx("span",{className:"team-portrait__monogram",role:"img","aria-label":e.name,children:wp(e.name)}):n.jsx("img",{src:e.image,alt:e.name,loading:"lazy",onError:()=>i(!0)}),n.jsx("span",{className:"team-card-badge",children:e.role.split(" ").slice(-1)[0]})]})}function _p(){const e=[ar,or,Hs];return n.jsxs("div",{className:"team-page",children:[n.jsx("style",{children:bp}),n.jsx(pe,{breadcrumb:"Dove Health > About",title:"Meet our team",children:"Experienced, compassionate clinicians dedicated to your recovery and well-being."}),n.jsx("section",{className:"dh-section",children:n.jsxs("div",{className:"dh-container dh-grid team-philosophy",children:[n.jsxs("div",{className:"dh-col-5","data-reveal":!0,children:[n.jsx("h2",{className:"dh-h2",children:Jt.title}),n.jsx("p",{className:"dh-lead",children:Jt.description})]}),n.jsx("ul",{className:"dh-col-6 dh-col-start-7 team-principles",children:Jt.principles.map((t,i)=>{const s=e[i%3];return n.jsxs("li",{className:"team-principle","data-reveal":!0,style:{"--dh-reveal-delay":`${i*70}ms`},children:[n.jsx(s,{size:24,strokeWidth:1.6,"aria-hidden":"true"}),n.jsx("h3",{className:"dh-h3",children:t.title}),n.jsx("p",{children:t.description})]},i)})})]})}),n.jsx("section",{className:"dh-section dh-section--paper",children:n.jsxs("div",{className:"dh-container",children:[n.jsxs("div",{className:"dh-grid team-section-head","data-reveal":!0,children:[n.jsx("h2",{className:"dh-h2 dh-col-6",children:"Our clinical team"}),n.jsx("p",{className:"dh-lead dh-col-5 dh-col-start-8",children:"Skilled professionals committed to your journey toward recovery and wellness."})]}),n.jsx("div",{className:"team-grid",children:xp.map(t=>n.jsxs("article",{className:"team-card","data-reveal":!0,children:[n.jsx(jp,{member:t}),n.jsx("h3",{className:"dh-h3 team-card-name",children:t.name}),n.jsx("p",{className:"team-card-role",children:t.role}),n.jsxs("div",{className:"team-card-meta",children:[n.jsxs("div",{children:[n.jsx("p",{className:"team-card-meta-label",children:"Qualifications"}),n.jsx("p",{className:"team-card-meta-value",children:t.qualifications})]}),n.jsxs("div",{children:[n.jsx("p",{className:"team-card-meta-label",children:"Experience"}),n.jsx("p",{className:"team-card-meta-value",children:t.experience})]})]}),n.jsx("p",{className:"team-card-bio",children:t.bio}),n.jsx("p",{className:"team-card-meta-label",style:{marginBottom:10},children:"Areas of expertise"}),n.jsx("div",{className:"team-card-tags",children:t.expertise.map((i,s)=>n.jsx("span",{className:"team-card-tag",children:i},s))})]},t.id))})]})}),n.jsx(nt,{title:"Ready to start your journey?",text:"Our experienced team is ready to support you with compassionate, evidence-based care.",children:n.jsxs("a",{href:"/book-appointment",className:"dh-btn dh-btn--light",children:["Book your appointment today",n.jsx(Y,{})]})})]})}const kp={conditions:cr,warning_signs:ei,recovery:lr,support:fn,treatment:rr,symptoms:ei,prevention:fn,struggling:Hs},Sp=`
  .res-layout { align-items: start; }

  .res-nav { position: sticky; top: calc(var(--dh-header-h) + 32px); }

  .res-nav__list { margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--dh-ink); }
  .res-nav__list li { border-bottom: 1px solid var(--dh-line); }

  .res-category-btn {
    display: grid;
    grid-template-columns: 22px minmax(0, 1fr);
    gap: 4px 14px;
    width: 100%;
    padding: 18px 12px 18px 14px;
    border: 0;
    border-left: 2px solid transparent;
    background: transparent;
    font-family: var(--dh-font-sans);
    text-align: left;
    cursor: pointer;
    transition: background-color 0.2s, border-color 0.2s;
  }

  .res-category-btn:hover { background: var(--dh-paper); }

  .res-category-btn.active { border-left-color: var(--dh-brand); background: var(--dh-paper); }

  .res-category-icon { grid-row: span 2; padding-top: 1px; color: var(--dh-dove); }
  .res-category-btn.active .res-category-icon { color: var(--dh-brand); }

  .res-category-btn h3 {
    margin: 0;
    font-size: 15.5px;
    font-weight: 600;
    line-height: 1.4;
    color: var(--dh-ink);
  }

  .res-category-btn p { margin: 0; font-size: 13.5px; line-height: 1.55; color: var(--dh-muted); }

  .res-content-head { margin-bottom: 32px; }
  .res-content-head .dh-lead { margin-top: 14px; }

  .res-list { border-top: 1px solid var(--dh-line-strong); }
  .res-item { border-bottom: 1px solid var(--dh-line); }

  .res-item-trigger {
    width: 100%;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 24px;
    padding: 24px 0;
    border: 0;
    background: transparent;
    font-family: var(--dh-font-sans);
    text-align: left;
    cursor: pointer;
  }

  .res-item-trigger h3 {
    margin: 0 0 6px;
    font-size: 1.15rem;
    font-weight: 600;
    letter-spacing: -0.012em;
    color: var(--dh-ink);
    transition: color 0.2s;
  }

  .res-item-trigger:hover h3 { color: var(--dh-brand); }

  .res-item-trigger p { margin: 0; font-size: 15px; line-height: 1.6; color: var(--dh-muted); }

  .res-item-chevron {
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    display: grid;
    place-items: center;
    border: 1px solid var(--dh-line-strong);
    border-radius: 50%;
    color: var(--dh-ink);
    transition: background-color 0.2s, border-color 0.2s, color 0.2s;
  }

  .res-item-chevron svg { transition: transform 0.3s var(--dh-ease); }
  .res-item-chevron svg.open { transform: rotate(180deg); }
  .res-item.is-open .res-item-chevron { background: var(--dh-ink); border-color: var(--dh-ink); color: #fff; }

  .res-item-body {
    max-width: 68ch;
    padding: 0 0 30px;
    font-size: 16px;
    line-height: 1.8;
    color: var(--dh-ink-2);
    white-space: pre-wrap;
    animation: res-open 0.3s var(--dh-ease);
  }

  @keyframes res-open {
    from { opacity: 0; transform: translateY(-4px); }
    to { opacity: 1; transform: none; }
  }

  @media (max-width: 959px) {
    .res-nav { position: static; }
  }
`;function Tp(){const[e,t]=f.useState("conditions"),[i,s]=f.useState(null),a=Ar.filter(o=>o.category===e),r=ti.find(o=>o.id===e);return n.jsxs("div",{className:"resources-page",children:[n.jsx("style",{children:Sp}),n.jsx(pe,{breadcrumb:"Dove Health > Resources",title:"Educational resources",children:"Learn about mental health conditions, recognize warning signs, and discover recovery strategies."}),n.jsx("section",{className:"dh-section",children:n.jsxs("div",{className:"dh-container dh-grid res-layout",children:[n.jsx("nav",{className:"dh-col-4 res-nav","aria-label":"Resource categories",children:n.jsx("ul",{className:"res-nav__list",children:ti.map(o=>{const l=kp[o.id]||dr,c=e===o.id;return n.jsx("li",{children:n.jsxs("button",{onClick:()=>t(o.id),className:`res-category-btn ${c?"active":""}`,"aria-pressed":c,children:[n.jsx("div",{className:"res-category-icon","aria-hidden":"true",children:n.jsx(l,{size:20,strokeWidth:1.75})}),n.jsx("h3",{children:o.name}),n.jsx("p",{children:o.description})]})},o.id)})})}),n.jsxs("div",{className:"dh-col-8",children:[n.jsxs("div",{className:"res-content-head",children:[n.jsx("h2",{className:"dh-h2",children:r?.name}),n.jsx("p",{className:"dh-lead",children:r?.description})]}),n.jsx("div",{className:"res-list",children:a.map(o=>{const l=i===o.id;return n.jsxs("div",{className:`res-item${l?" is-open":""}`,children:[n.jsxs("button",{onClick:()=>s(l?null:o.id),className:"res-item-trigger","aria-expanded":l,children:[n.jsxs("div",{children:[n.jsx("h3",{children:o.title}),n.jsx("p",{children:o.description})]}),n.jsx("span",{className:"res-item-chevron","aria-hidden":"true",children:n.jsx(Pe,{size:18,className:l?"open":""})})]}),l&&n.jsx("div",{className:"res-item-body",children:o.content})]},o.id)})})]})]})}),n.jsxs(nt,{title:"Ready for professional support?",text:"These resources are educational. For personalized treatment and support, our experienced team is here to help.",children:[n.jsxs(z,{to:"/book-appointment",className:"dh-btn dh-btn--light",children:["Book appointment",n.jsx(Y,{})]}),n.jsx(z,{to:"/meet-the-team",className:"dh-btn dh-btn--outline-light",children:"Meet our team"})]})]})}function Os(){return f.useEffect(()=>{window.location.replace(Ye)},[]),n.jsxs("p",{className:"dh-container",style:{padding:"64px 0"},children:["Opening the employee portal… ",n.jsx("a",{href:Ye,children:"Continue"})]})}const Pp=`
  .strategy-intro__title { margin-bottom: clamp(28px, 4vw, 44px); }

  .strategy-intro__statement {
    margin: 0;
    padding-left: clamp(20px, 3vw, 36px);
    border-left: 2px solid var(--dh-accent-soft);
    font-family: var(--dh-font-serif);
    font-size: clamp(1.5rem, 1.15rem + 1.2vw, 2.3rem);
    font-weight: 400;
    line-height: 1.32;
    letter-spacing: -0.014em;
    color: var(--dh-ink);
    text-wrap: pretty;
  }

  .strategy-intro__rest { margin-top: clamp(28px, 4vw, 40px); }

  .strategy-pillars {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  @media (min-width: 860px) {
    .strategy-pillars { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .strategy-pillar + .strategy-pillar { border-left: 1px solid rgba(255, 255, 255, 0.16); }
    .strategy-pillar { padding: 8px clamp(24px, 3vw, 44px); }
    .strategy-pillar:first-child { padding-left: 0; }
    .strategy-pillar:last-child { padding-right: 0; }
  }

  @media (max-width: 859px) {
    .strategy-pillar { padding: 28px 0; border-top: 1px solid rgba(255, 255, 255, 0.16); }
    .strategy-pillar:first-child { border-top: 0; padding-top: 0; }
  }

  .strategy-pillars-section {
    background:
      radial-gradient(70% 120% at 100% 0%, rgba(67, 101, 133, 0.32), transparent 60%),
      var(--dh-night);
  }

  .strategy-pillar__top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 28px;
  }

  .strategy-pillar__icon {
    display: grid;
    place-items: center;
    width: 56px;
    height: 56px;
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-radius: 50%;
    color: #9fbad6;
    transition: background-color 0.4s var(--dh-ease-out), color 0.4s, border-color 0.4s;
  }

  .strategy-pillar:hover .strategy-pillar__icon { background: #fff; border-color: #fff; color: var(--dh-night); }

  .strategy-pillar__num {
    font-family: var(--dh-font-serif);
    font-size: 22px;
    font-style: italic;
    color: var(--dh-accent-soft);
  }

  .strategy-pillar h3 { margin-bottom: 12px; font-family: var(--dh-font-serif); font-size: 1.55rem; font-weight: 400; letter-spacing: -0.01em; }

  .strategy-pillar p {
    margin: 0;
    font-size: 16px;
    line-height: 1.7;
    color: rgba(255, 255, 255, 0.74);
  }

  .strategy-closing .dh-prose > p { font-size: 18px; }
  .strategy-closing__rule { height: 1px; margin-bottom: clamp(40px, 5vw, 64px); background: var(--dh-ink); }
`,zs=[hr,ur,pr];function un({breadcrumb:e,title:t,introTitle:i,introParagraphs:s,cards:a,closingTitle:r,closingParagraphs:o,ctaTitle:l,ctaSubtitle:c,ctaLabel:d}){const[h,...u]=s;return n.jsxs("div",{className:"strategy-page",children:[n.jsx("style",{children:Pp}),n.jsx(pe,{breadcrumb:e,title:t}),n.jsx("section",{className:"dh-section",children:n.jsxs("div",{className:"dh-container",children:[n.jsx("h2",{className:"dh-h2 strategy-intro__title","data-reveal":!0,children:i}),n.jsx("div",{className:"dh-grid",children:n.jsx("p",{className:"strategy-intro__statement dh-col-8","data-reveal":!0,children:h})}),u.length>0&&n.jsx("div",{className:"dh-grid strategy-intro__rest",children:n.jsx("div",{className:"dh-prose dh-col-6 dh-col-start-7","data-reveal":!0,children:u.map((p,m)=>n.jsx("p",{children:p},m))})})]})}),n.jsx("section",{className:"dh-section dh-section--night dh-on-dark strategy-pillars-section",children:n.jsx("div",{className:"dh-container",children:n.jsx("ul",{className:"strategy-pillars",children:a.map((p,m)=>{const g=zs[m%zs.length];return n.jsxs("li",{className:"strategy-pillar","data-reveal":!0,style:{"--dh-reveal-delay":`${m*80}ms`},children:[n.jsxs("div",{className:"strategy-pillar__top",children:[n.jsx("span",{className:"strategy-pillar__icon",children:n.jsx(g,{size:24,strokeWidth:1.5,"aria-hidden":"true"})}),n.jsx("span",{className:"strategy-pillar__num","aria-hidden":"true",children:String(m+1).padStart(2,"0")})]}),n.jsx("h3",{className:"dh-h3",children:p.title}),n.jsx("p",{children:p.desc})]},p.title)})})})}),n.jsxs("section",{className:"dh-section strategy-closing",children:[n.jsx("div",{className:"dh-container",children:n.jsx("div",{className:"strategy-closing__rule","data-reveal":"rule","aria-hidden":"true"})}),n.jsxs("div",{className:"dh-container dh-grid",children:[n.jsx("h2",{className:"dh-h2 dh-col-5","data-reveal":!0,children:r}),n.jsx("div",{className:"dh-prose dh-col-7","data-reveal":!0,style:{"--dh-reveal-delay":"80ms"},children:o.map((p,m)=>n.jsx("p",{children:p},m))})]})]}),n.jsx(nt,{title:l,text:c,tone:"paper",children:n.jsxs("a",{href:"/contact-us",className:"dh-btn dh-btn--primary",children:[d,n.jsx(Y,{})]})})]})}function Np(){return n.jsx(un,{breadcrumb:"Dove Health > Personal objective",title:"Personal objective in mental health recovery",introTitle:"Creating meaningful life goals",introParagraphs:["Individuals living with mental health conditions can continue setting and achieving meaningful personal objectives. Recovery is not only about symptom management but also about building a fulfilling and independent life.","Personal goals provide motivation, direction, and hope, helping individuals move forward confidently."],cards:[{title:"Setting personal goals",desc:"Individuals can pursue goals related to career, education, relationships, and personal growth."},{title:"Managing symptoms",desc:"Treatment, therapy, and structured routines help individuals maintain emotional stability and focus."},{title:"Professional support",desc:"Our mental health professionals guide and support individuals throughout their recovery journey."}],closingTitle:"Achieving long-term success",closingParagraphs:["With proper treatment and support, individuals can live meaningful, productive, and independent lives. Dove Health is committed to helping every individual achieve recovery and wellness."],ctaTitle:"Start your recovery journey",ctaSubtitle:"Contact Dove Health today.",ctaLabel:"Contact us"})}function Cp(){return n.jsx(un,{breadcrumb:"Dove Health > Wellness recovery",title:"Comprehensive wellness recovery program",introTitle:"Supporting total wellness in recovery",introParagraphs:["Mental health recovery involves more than emotional healing — it includes physical health, psychological well-being, and overall life stability.","At Dove Health, we provide comprehensive care to support every aspect of an individual's wellness journey."],cards:[{title:"Holistic mental health care",desc:"Our programs address emotional, psychological, and physical health to ensure complete recovery."},{title:"Improving physical health",desc:"We help individuals manage physical conditions such as diabetes, heart disease, and lifestyle-related challenges."},{title:"Removing healthcare barriers",desc:"Our integrated care approach improves access to treatment, increases lifespan, and enhances quality of life."}],closingTitle:"Achieving long-term wellness",closingParagraphs:["Comprehensive wellness programs improve recovery outcomes, helping individuals live longer, healthier, and more fulfilling lives. Dove Health is committed to providing compassionate, professional care every step of the way."],ctaTitle:"Begin your wellness journey today",ctaSubtitle:"Contact Dove Health to learn more.",ctaLabel:"Contact us today"})}function Ap(){return n.jsx(un,{breadcrumb:"Dove Health > Doctor visits",title:"Collaborative doctor visits and treatment planning",introTitle:"Working together for better treatment outcomes",introParagraphs:["Successful mental health treatment requires strong communication and collaboration between the patient, doctor, caregivers, and recovery team.","A team-based approach ensures that treatment plans are personalized, effective, and focused on long-term recovery."],cards:[{title:"Open communication",desc:"Patients are encouraged to discuss symptoms, medication effects, and recovery goals openly with their healthcare providers."},{title:"Personalized treatment plans",desc:"Doctors develop individualized treatment plans based on each person's unique needs and recovery progress."},{title:"Better recovery outcomes",desc:"Collaborative care improves treatment success, patient confidence, and long-term mental health stability."}],closingTitle:"Supporting your mental health journey",closingParagraphs:["At Dove Health, our team works closely with doctors, families, and clients to ensure effective treatment and recovery. We are committed to helping individuals achieve stability, independence, and a healthier future."],ctaTitle:"Partner with us in your recovery",ctaSubtitle:"Contact Dove Health today.",ctaLabel:"Schedule a consultation"})}const Mp=`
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
`;function Rt({breadcrumb:e,title:t,introTitle:i,introText:s,services:a,ctaTitle:r,ctaText:o,image:l}){return n.jsxs("div",{className:"service-page",children:[n.jsx("style",{children:Mp}),n.jsx(pe,{breadcrumb:e,title:t,image:l?{src:l.src,alt:t,ratio:"4 / 3",focus:l.focus}:void 0}),n.jsx("section",{className:"dh-section",children:n.jsxs("div",{className:"dh-container dh-grid svc-layout",children:[n.jsxs("div",{className:"dh-col-4 svc-intro","data-reveal":!0,children:[n.jsx("h2",{className:"dh-h2",children:i}),n.jsx("p",{className:"dh-lead",children:s})]}),n.jsx("ol",{className:"dh-col-8 svc-list",children:a.map((c,d)=>n.jsx(Dp,{index:d,...c},d))})]})}),n.jsx(nt,{title:r,text:o,children:n.jsxs(z,{to:"/book-appointment",className:"dh-btn dh-btn--light",children:["Book Appointment",n.jsx(Y,{})]})})]})}function Dp({index:e,title:t,summary:i,what:s,who:a,expect:r}){const[o,l]=f.useState(!1),c=`svc-details-${e}`;return n.jsxs("li",{className:`svc-item${o?" is-open":""}`,"data-reveal":!0,style:{"--dh-reveal-delay":`${e%3*60}ms`},children:[n.jsxs("div",{className:"svc-item__row",children:[n.jsx("span",{className:"dh-index","aria-hidden":"true",children:String(e+1).padStart(2,"0")}),n.jsx("h3",{className:"dh-h3 svc-item__title",children:t}),n.jsx("p",{className:"svc-item__summary",children:i}),n.jsxs("button",{type:"button",className:`svc-toggle${o?" open":""}`,onClick:()=>l(!o),"aria-expanded":o,"aria-controls":c,children:[o?"Show less":"Learn More",n.jsx("span",{className:"svc-toggle__icon","aria-hidden":"true",children:n.jsx(Pe,{size:15})})]})]}),n.jsx("div",{id:c,className:`svc-details${o?" open":""}`,"aria-hidden":!o,children:n.jsx("div",{className:"svc-details__inner",children:n.jsxs("div",{className:"svc-details__list",children:[n.jsxs("div",{children:[n.jsx("p",{className:"svc-detail__label",children:"What it is"}),n.jsx("p",{className:"svc-detail__text",children:s})]}),n.jsxs("div",{children:[n.jsx("p",{className:"svc-detail__label",children:"Who it's for"}),n.jsx("p",{className:"svc-detail__text",children:a})]}),n.jsxs("div",{children:[n.jsx("p",{className:"svc-detail__label",children:"What to expect"}),n.jsx("p",{className:"svc-detail__text",children:r})]})]})})})]})}const Ep=[{title:"Therapy Services",summary:"One-on-one, family, and group sessions to talk through what you're going through.",what:"Regular talk-therapy sessions with a licensed counselor, either on your own, with your family, or in a small group with others going through similar things.",who:"Anyone who wants a safe space to talk through stress, emotions, relationships, or mental health challenges with professional support.",expect:"You'll meet with a counselor on a regular schedule, talk openly about what's going on, and work together on ways to feel better and cope."},{title:"Psychiatric Care",summary:"Medical support to help manage symptoms and find the right treatment.",what:"Appointments with a psychiatric provider to review how you're doing, adjust or manage any medications, and check in on your overall mental health.",who:"People who may benefit from medication as part of their treatment, or who want a professional opinion on what's going on and how to manage it.",expect:"A conversation about your symptoms and history, a clear explanation of any treatment options, and regular follow-ups to see how things are working."},{title:"Support Services",summary:"Extra help connecting you to the resources and support you need.",what:"Hands-on help connecting you with community resources, support during a crisis, and someone to help coordinate your care.",who:"Anyone who needs extra support getting connected to services, navigating a difficult moment, or staying on track with their care.",expect:"A dedicated team member who helps you find resources, checks in with you, and is there to help if things become urgent."},{title:"Child & Adolescent",summary:"Specialized support for kids and teens, plus guidance for parents.",what:"Age-appropriate counseling for children and teens, including play-based sessions for younger kids, plus guidance to help parents support their child at home.",who:"Children and teenagers facing emotional, behavioral, or social challenges, and the parents supporting them.",expect:"A comfortable, age-appropriate space for your child to open up, along with regular guidance for you as a parent on how to help at home and at school."},{title:"Evidence-Based Care",summary:"Proven approaches to help you build healthier thoughts and habits.",what:"Structured therapy approaches that help you notice unhelpful thinking patterns, manage difficult emotions, and work through past experiences that still affect you today.",who:"Anyone working through anxiety, low mood, difficult emotions, or the lasting effects of a hard experience.",expect:"Practical sessions with clear tools and techniques you can practice both in session and in everyday life."},{title:"Recovery Focused",summary:"A care plan built around your goals, for the long run.",what:"A treatment plan built specifically around your personal goals, with ongoing support to help you keep making progress over time.",who:"Anyone working toward greater stability, independence, and a better quality of life, at any stage of their journey.",expect:"A plan that's yours — built around what matters to you, reviewed regularly, and adjusted as your needs change."}];function Rp(){return n.jsx(Rt,{breadcrumb:"Dove Health > Services > OMHC",title:"Outpatient Mental Health Clinic (OMHC)",introTitle:"Comprehensive Mental Health Care",introText:"Our OMHC program offers therapy, medical support, and recovery help to anyone looking to feel more stable, independent, and well.",services:Ep,image:{src:$s,focus:"45% 40%"},ctaTitle:"Start Your Recovery Today",ctaText:"Schedule your consultation with our mental health professionals."})}const Vp=[{title:"Life Skills Development",summary:"Building everyday habits that make daily life easier to manage.",what:"We help you build steady daily routines — things like personal care, managing your time, and keeping your home running smoothly.",who:"Anyone who finds it hard to keep up with everyday tasks or wants more structure and confidence in daily life.",expect:"Hands-on practice with simple routines, with a counselor checking in regularly to see what's working and adjust as needed."},{title:"Social Skills Enhancement",summary:"Feeling more comfortable connecting with people around you.",what:"We work on practical ways to communicate clearly, build healthy relationships, and feel more at ease being part of your community.",who:"Anyone who feels isolated, struggles in social situations, or wants to reconnect with people and activities.",expect:"Supportive practice through real conversations and activities, building confidence one step at a time."},{title:"Emotional Support",summary:"Tools to help you manage stress and stay steady through hard moments.",what:"We teach simple ways to manage stress, stay calm under pressure, and work through problems instead of feeling overwhelmed by them.",who:"Anyone dealing with ongoing stress, strong emotions, or difficulty staying calm in tough situations.",expect:"A supportive space to learn and practice coping tools you can use anytime things start to feel like too much."},{title:"Career Support",summary:"Getting ready and feeling confident to find a job.",what:"We help you get ready for work — from building a resume and practicing interviews to figuring out what kind of job might be a good fit.",who:"Anyone looking to find a job, return to work, or explore what career path might work for them.",expect:"One-on-one guidance through every step, from preparing for interviews to thinking through long-term career goals."},{title:"Educational Support",summary:"Help building new skills and continuing your education.",what:"We connect you with training programs and educational resources, and support you in building new skills at your own pace.",who:"Anyone interested in finishing school, learning a trade, or building new skills to support their goals.",expect:"Guidance finding the right program for you, plus ongoing support to help you stick with it and succeed."},{title:"Independent Living",summary:"Practical skills to help you live more independently.",what:"We help with the everyday basics of independent living — getting around town, managing money, and speaking up for what you need.",who:"Anyone working toward living more independently and confidently managing day-to-day responsibilities.",expect:"Practical, real-world practice with transportation, budgeting, and self-advocacy, with support every step of the way."}];function Ip(){return n.jsx(Rt,{breadcrumb:"Dove Health > Services > PRP",title:"Psychiatric Rehabilitation Program (PRP)",introTitle:"Building Skills for Independent Living",introText:"Our Psychiatric Rehabilitation Program helps you build everyday life skills, feel more confident around others, and work toward greater independence.",services:Vp,image:{src:Ys,focus:"55% 40%"},ctaTitle:"Start PRP Services Today",ctaText:"Take the first step toward independence and recovery."})}const Lp=[{title:"Improved Communication",summary:"Helping your family talk to each other more openly and with less tension.",what:"We help family members really listen to each other, share their feelings calmly, and talk through tough topics without it turning into an argument.",who:"Families who find it hard to talk things through, often misunderstand each other, or avoid bringing up difficult subjects.",expect:"You'll sit down with a counselor who guides the conversation, teaches simple ways to talk and listen, and gives you things to practice together at home."},{title:"Conflict Resolution",summary:"Helping your family handle disagreements in a calmer, healthier way.",what:"We help families notice the patterns behind repeated arguments and learn simple steps to work through problems together instead of fighting about them.",who:"Families dealing with ongoing arguments, tension after a big change at home, or stress that keeps building up.",expect:"A calm, guided space where everyone gets to share their side. You'll leave with practical steps you can start using right away at home."},{title:"Emotional Support",summary:"Helping family members feel heard, supported, and closer to one another.",what:"We work with your family to rebuild trust, talk through difficult emotions, and support each other through hard times.",who:"Families supporting a loved one going through a mental health challenge, recovery, or a major life change.",expect:"A caring, judgment-free space where every person in the family gets a chance to share how they're feeling and be heard."},{title:"Caregiver Guidance",summary:"Giving caregivers the tools and support they need.",what:"We explain mental health conditions in plain language and share simple, practical ways to support a loved one without burning yourself out.",who:"Parents, spouses, or family members who are the main support person for someone in treatment or recovery.",expect:"Clear answers to your questions about your loved one's condition and treatment, plus ongoing support so you don't have to do it alone."},{title:"Collaborative Planning",summary:"Bringing your whole family into your loved one's recovery plan.",what:"We bring your family together with your loved one's care team to set shared goals and agree on how everyone can help.",who:"Families who want to stay involved and informed about a loved one's treatment, working closely with our clinical team.",expect:"Regular check-ins with your family and your loved one's care team, with clear next steps everyone understands."},{title:"Long-Term Wellness",summary:"Helping your family stay strong and healthy for the long run.",what:"Once things are on track, we offer ongoing sessions that help keep your family's progress steady and help prevent setbacks.",who:"Families who've completed counseling and want to keep their progress going and avoid slipping back into old patterns.",expect:"Occasional check-in sessions, a simple plan for handling tough moments, and support whenever you need it."}];function Bp(){return n.jsx(Rt,{breadcrumb:"Dove Health > Services > Family Counseling",title:"Family Counseling Services",introTitle:"Supporting Families Through Recovery",introText:"Our family counseling services help families talk to each other more openly, work through disagreements, and build a home life that supports everyone's wellbeing.",services:Lp,image:{src:Gs,focus:"40% 40%"},ctaTitle:"Strengthen Your Family's Recovery",ctaText:"Schedule a family counseling session today."})}const Op=[{title:"Emotional Support",summary:"A safe, private space to talk without being judged.",what:"A private, caring space where you can talk openly about what you're going through, with a counselor who listens without judgment.",who:"Anyone who wants a confidential space to talk through what's on their mind, with professional support along the way.",expect:"A welcoming first conversation where you set the pace, followed by regular sessions built around what you need."},{title:"Evidence-Based Therapy",summary:"Proven approaches to help you think and feel better.",what:"Structured techniques that help you notice unhelpful thinking patterns, stay present and grounded, and work through past experiences in a supportive way.",who:"Anyone working through anxious or negative thoughts, looking to feel calmer day to day, or processing a difficult past experience.",expect:"Practical sessions with clear tools you can use both in session and in your everyday life."},{title:"Symptom Management",summary:"Help easing stress, anxiety, and low mood.",what:"Practical strategies to help you manage stress, ease anxious feelings, and lift a low mood, so daily life feels more manageable.",who:"Anyone dealing with ongoing stress, anxiety, or feelings of sadness that are affecting their daily life.",expect:"A supportive space to talk through what you're feeling, along with simple tools to help you feel steadier between sessions."},{title:"Personal Growth",summary:"Building confidence and working toward what matters to you.",what:"We work with you to build self-confidence, set meaningful goals, and grow in the areas of life that matter most to you.",who:"Anyone wanting to grow personally, build self-confidence, or work toward specific life goals.",expect:"Collaborative sessions focused on your goals, with encouragement and accountability along the way."},{title:"Relationship Improvement",summary:"Healthier communication and stronger relationships.",what:"We help you build stronger communication skills, set healthy boundaries, and handle disagreements in relationships more calmly.",who:"Anyone wanting to improve their relationships, friendships, or family dynamics through better communication.",expect:"Practical guidance and real examples to help you communicate more clearly and confidently in your relationships."},{title:"Long-Term Wellness",summary:"Support to help you stay well over the long run.",what:"Ongoing support to help you stay emotionally steady, keep your mental health on track, and maintain the progress you've made.",who:"Anyone wanting continued support to maintain their emotional wellbeing and prevent setbacks over time.",expect:"Regular check-ins and a plan that evolves with you, so you always have support when you need it."}];function zp(){return n.jsx(Rt,{breadcrumb:"Dove Health > Services > Personal Counseling",title:"Personal Counseling Services",introTitle:"Confidential Support for Emotional Wellness",introText:"Personal counseling gives you a safe, private space to talk through what you're feeling, work through challenges, and build a healthier, more fulfilling life.",services:Op,image:{src:Ks,focus:"70% 45%"},ctaTitle:"Begin Your Counseling Journey",ctaText:"Schedule a confidential counseling session today."})}function Fp(){const{pathname:e}=Ct();return mr(e),n.jsxs(n.Fragment,{children:[n.jsx(kr,{}),n.jsx(yr,{}),n.jsx("main",{className:"min-h-screen dh-main",children:n.jsx("div",{className:"dh-route",children:n.jsxs($o,{children:[n.jsx(H,{path:"/",element:n.jsx(dl,{})}),n.jsx(H,{path:"/about-us",element:n.jsx(fl,{})}),n.jsx(H,{path:"/meet-the-team",element:n.jsx(_p,{})}),n.jsx(H,{path:"/resources",element:n.jsx(Tp,{})}),n.jsx(H,{path:"/contact-us",element:n.jsx(dp,{})}),n.jsx(H,{path:"/faq",element:n.jsx(up,{})}),n.jsx(H,{path:"/treatment-recovery",element:n.jsx(fp,{})}),n.jsx(H,{path:"/book-appointment",element:n.jsx(yp,{})}),n.jsx(H,{path:"/employee",element:n.jsx(Os,{})}),n.jsx(H,{path:"/employee/*",element:n.jsx(Os,{})}),n.jsx(H,{path:"/strategies/personal-objective",element:n.jsx(Np,{})}),n.jsx(H,{path:"/strategies/wellness-recovery",element:n.jsx(Cp,{})}),n.jsx(H,{path:"/strategies/doctor-visits",element:n.jsx(Ap,{})}),n.jsx(H,{path:"/services/omhc",element:n.jsx(Rp,{})}),n.jsx(H,{path:"/services/prp",element:n.jsx(Ip,{})}),n.jsx(H,{path:"/services/family-counselling",element:n.jsx(Bp,{})}),n.jsx(H,{path:"/services/personal-counselling",element:n.jsx(zp,{})})]})},e)}),n.jsx(_r,{}),n.jsx(wr,{}),n.jsx(Sr,{bottom:"6rem",right:"1.625rem"}),n.jsx(Hr,{})]})}const Hp=f.lazy(()=>qo(()=>import("./EmployeeApp-BodpKkCT.js"),__vite__mapDeps([0,1,2,3,4]))),Fs=Uo.createRoot(document.getElementById("root"));gr()?Fs.render(n.jsx(pn.StrictMode,{children:n.jsx(mn,{children:n.jsx(f.Suspense,{fallback:null,children:n.jsx(Hp,{})})})})):Fs.render(n.jsx(pn.StrictMode,{children:n.jsx(rp,{children:n.jsx(mn,{children:n.jsx(Fp,{})})})}));export{_r as E,$p as M,pe as P,kr as R,fr as l,mr as u};
