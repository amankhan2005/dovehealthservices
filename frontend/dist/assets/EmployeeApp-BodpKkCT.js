import{j as e}from"./client-CpVb-17_.js";import{r as n,L as K,d as ke,i as Ne,u as Ee,N as ze,R as Se,a as H,e as Ce,c as De}from"./react-B0SUeHDs.js";import{g as Le}from"./qrEncoder-DRapHanh.js";import{O as Z,k as O,Q as de,V as ge,W as Q,Y as Oe,i as X,Z as Pe,_ as Te,y as $e,L as Ue,h as pe,D as fe,$ as Ae,E as ve,a0 as Fe,a1 as Ie,X as _e,a2 as Me,a3 as be,J as Be,a4 as Re,g as Ye}from"./icons-qMjrNI-J.js";import{P as He,u as qe,R as Ge,l as We,E as Ve,M as Ke}from"./main-CBqEwa4G.js";function Ze({value:a,size:r=148,title:t="QR code"}){const s=n.useMemo(()=>{try{return Le(a)}catch{return null}},[a]);if(!s)return null;const i=s.length,o=4,l=i+o*2,c=s.flatMap((v,u)=>v.map((N,T)=>N?`M${T+o} ${u+o}h1v1h-1z`:null)).filter(Boolean).join("");return e.jsxs("svg",{viewBox:`0 0 ${l} ${l}`,width:r,height:r,role:"img","aria-label":t,shapeRendering:"crispEdges",className:"emp-qr-svg",children:[e.jsx("rect",{width:l,height:l,fill:"#ffffff"}),e.jsx("path",{d:c,fill:"#16314F"})]})}const ye="/api/survey/employee",Qe=`${ye}/auth/google/start`;let re=null;const G=a=>{re=a||null};class ce extends Error{constructor(r,t,s){super(r),this.status=t,this.data=s||{},this.errors=s?.errors||{}}}const Je=a=>new Promise(r=>setTimeout(r,a));async function L(a,{method:r="GET",body:t}={}){const s=typeof FormData<"u"&&t instanceof FormData,i=()=>fetch(`${ye}${a}`,{method:r,credentials:"same-origin",headers:{Accept:"application/json",...t!==void 0&&!s?{"Content-Type":"application/json"}:{},...r!=="GET"&&re?{"X-CSRF-Token":re}:{}},body:t===void 0?void 0:s?t:JSON.stringify(t)});let o;try{o=await i(),r==="GET"&&(o.status===502||o.status===504)&&(await Je(2e3),o=await i())}catch{throw new ce("We couldn't reach the server. Check your connection and try again.",0)}const l=await o.json().catch(()=>null);if(!o.ok)throw new ce(l?.message||`Request failed (${o.status}).`,o.status,l);return l}function J(a,{weekday:r=!0}={}){if(!a)return"";const[t,s,i]=a.split("-").map(Number);return new Date(Date.UTC(t,s-1,i)).toLocaleDateString("en-US",{timeZone:"UTC",...r?{weekday:"long"}:{},month:"long",day:"numeric",year:"numeric"})}function ne(a,r,t=!1){return a?new Date(a).toLocaleString("en-US",{timeZone:r||void 0,month:"short",day:"numeric",year:"numeric",...t?{hour:"numeric",minute:"2-digit"}:{}}):""}const te={domain:"That Google account isn't a Dove Health company account. Please sign in with your official @dovehealthservices.com Google account.",workspace:"That account isn't managed by Dove Health's Google Workspace. Please use your official Dove Health company account.",unverified:"Google hasn't verified the email address of that account, so it can't be used here.",disabled:"Your access to the employee area has been turned off. Please contact the Dove Health office if you think this is a mistake.",expired:"Sign-in took too long or was interrupted. Please try again.",cancelled:"Sign-in was cancelled. Continue with Google when you're ready.",google:"We couldn't complete sign-in with Google. Please try again.",unavailable:"Employee sign-in isn't available right now. Please try again later."},Xe={signed_out:"You've signed out of the employee area.",expired:"Your session has ended. Please sign in again.",disabled:te.disabled};function ea(){return e.jsxs("svg",{viewBox:"0 0 48 48",width:"20",height:"20","aria-hidden":"true",children:[e.jsx("path",{fill:"#EA4335",d:"M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"}),e.jsx("path",{fill:"#4285F4",d:"M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"}),e.jsx("path",{fill:"#FBBC05",d:"M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"}),e.jsx("path",{fill:"#34A853",d:"M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"})]})}const aa=`
  .emp-gate {
    min-height: calc(100vh - var(--dh-header-h));
    display: grid;
    place-items: center;
    padding: clamp(48px, 8vw, 96px) var(--dh-gutter);
    background: var(--dh-paper);
  }
  .emp-gate-card {
    width: 100%;
    max-width: 460px;
    padding: clamp(30px, 5vw, 44px);
    border: 1px solid var(--dh-line);
    border-radius: var(--dh-radius-lg);
    background: #fff;
    text-align: center;
    animation: dh-rise 0.8s var(--dh-ease-out) both;
  }
  .emp-gate-icon {
    width: 56px;
    height: 56px;
    margin: 0 auto 22px;
    display: grid;
    place-items: center;
    border-radius: var(--dh-radius);
    background: var(--dh-brand);
    color: #fff;
  }
  .emp-gate-card h1 {
    margin: 0 0 10px;
    font-family: var(--dh-font-display);
    font-size: 2rem;
    font-weight: 450;
    letter-spacing: -0.02em;
    color: var(--dh-ink);
  }
  .emp-gate-card > p { margin: 0 0 24px; font-size: 15px; line-height: 1.65; color: var(--dh-ink-2); }
  .emp-gate-card > .emp-gate-msg {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin: 0 0 14px;
    padding: 13px 14px;
    border-radius: var(--dh-radius);
    font-size: 14px;
    line-height: 1.55;
    text-align: left;
  }
  .emp-gate-msg svg { flex-shrink: 0; margin-top: 2px; }
  .emp-gate-msg--rule { background: var(--dh-sky-50); border: 1px solid var(--dh-sky-200); color: var(--dh-ink); font-weight: 500; }
  .emp-gate-msg--rule svg { color: var(--dh-brand); }
  .emp-gate-msg--error { background: var(--dh-crisis-50); color: #9b1c14; }
  .emp-gate-msg--info { background: var(--dh-paper); color: var(--dh-ink-2); }
  .emp-google {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    width: 100%;
    min-height: 54px;
    margin-top: 22px;
    padding: 0 20px;
    border: 1px solid var(--dh-line-strong);
    border-radius: var(--dh-radius);
    background: #fff;
    font-size: 15.5px;
    font-weight: 600;
    color: var(--dh-ink);
    text-decoration: none;
    box-shadow: 0 1px 2px rgba(15, 37, 64, 0.08);
    transition: border-color 0.2s, box-shadow 0.3s var(--dh-ease-out), transform 0.3s var(--dh-ease-out);
  }
  .emp-google:hover { border-color: #9fb3c8; transform: translateY(-1px); box-shadow: 0 12px 24px -14px rgba(15, 37, 64, 0.45); }
  .emp-google:active { transform: none; }
  .emp-google[aria-disabled="true"] { opacity: 0.5; pointer-events: none; }
  .emp-gate-card > .emp-gate-note { margin: 20px 0 0; font-size: 13px; color: var(--dh-muted); }
  @media (prefers-reduced-motion: reduce) { .emp-gate-card { animation: none; } .emp-google:hover { transform: none; } }
`;function sa({error:a,notice:r,enabled:t=!0}){const s=te[a]||null,i=!s&&r?Xe[r]:null;return e.jsxs("div",{className:"emp-gate",children:[e.jsx("style",{children:aa}),e.jsxs("div",{className:"emp-gate-card",children:[e.jsx("div",{className:"emp-gate-icon",children:e.jsx(Z,{size:22,"aria-hidden":"true"})}),e.jsx("h1",{children:"Employee access"}),e.jsx("p",{children:"This area is for Dove Health staff. Sign in with Google to continue."}),s&&e.jsxs("p",{className:"emp-gate-msg emp-gate-msg--error",role:"alert",children:[e.jsx(O,{size:16,"aria-hidden":"true"}),e.jsx("span",{children:s})]}),i&&e.jsxs("p",{className:"emp-gate-msg emp-gate-msg--info",role:"status",children:[e.jsx(de,{size:16,"aria-hidden":"true"}),e.jsx("span",{children:i})]}),e.jsxs("p",{id:"emp-account-rule",className:"emp-gate-msg emp-gate-msg--rule",children:[e.jsx(ge,{size:16,"aria-hidden":"true"}),e.jsx("span",{children:"Please sign in using your official Dove Health company Google account. Personal email accounts are not permitted."})]}),t?e.jsxs("a",{href:Qe,className:"emp-google","aria-describedby":"emp-account-rule",children:[e.jsx(ea,{}),"Continue with Google"]}):e.jsxs("p",{className:"emp-gate-msg emp-gate-msg--info",role:"status",children:[e.jsx(de,{size:16,"aria-hidden":"true"}),e.jsx("span",{children:te.unavailable})]}),e.jsx("p",{className:"emp-gate-note",children:"Google confirms who you are; Dove Health never sees your Google password."})]})]})}const he={available:{label:"Available now",tone:"ok",icon:Pe},cooldown:{label:"Submitted",tone:"wait",icon:Q},completed:{label:"Completed",tone:"done",icon:X},not_open:{label:"Not open yet",tone:"off",icon:Q},closed:{label:"Closed",tone:"off",icon:Z},inactive:{label:"Not available",tone:"off",icon:Z}},se=`
  .emp-side { display: grid; gap: 16px; }
  .emp-panel { padding: 18px 20px; border: 1px solid var(--dh-line); border-radius: var(--dh-radius-lg); background: #fff; box-shadow: var(--dh-shadow-xs); }
  .emp-panel h2 { display: flex; align-items: center; gap: 8px; margin: 0 0 4px; font-size: 1rem; font-weight: 600; color: var(--dh-ink); }
  .emp-panel h2 svg { color: var(--dh-dove); }
  .emp-panel > p { margin: 0 0 12px; font-size: 13.5px; color: var(--dh-muted); }

  .emp-status-list { margin: 0; padding: 0; list-style: none; }
  .emp-status-item { padding: 14px 0; border-top: 1px solid var(--dh-line); }
  .emp-status-item:first-child { border-top: 0; padding-top: 6px; }
  .emp-status-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 10px; }
  .emp-status-top strong { font-size: 14.5px; color: var(--dh-ink); }
  .emp-chip { display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px; border-radius: 999px; font-size: 12px; font-weight: 600; }
  .emp-chip--ok { background: var(--dh-success-50); color: var(--dh-success); }
  .emp-chip--wait { background: #fbf3e1; color: #7a5200; }
  .emp-chip--done { background: var(--dh-sky-50); color: var(--dh-brand); }
  .emp-chip--off { background: var(--dh-paper-2); color: var(--dh-ink-2); }

  .emp-wait { margin-top: 12px; padding: 12px 14px; border-radius: var(--dh-radius); background: var(--dh-paper); }
  .emp-wait strong { display: block; font-size: 13.5px; color: var(--dh-ink); }
  .emp-wait span { display: block; margin-top: 2px; font-size: 13px; color: var(--dh-muted); }
  .emp-wait-bar { height: 5px; margin-top: 10px; overflow: hidden; border-radius: 999px; background: var(--dh-line); }
  .emp-wait-bar > div { height: 100%; border-radius: inherit; background: var(--dh-brand); }

  .emp-meta { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin: 12px 0 0; font-size: 13px; }
  .emp-meta dt { color: var(--dh-muted); }
  .emp-meta dd { margin: 2px 0 0; font-weight: 600; color: var(--dh-ink); }
  .emp-open { display: inline-flex; margin-top: 12px; font-size: 14px; font-weight: 600; color: var(--dh-brand); }

  .emp-history { margin: 0; padding: 0; list-style: none; }
  .emp-history li { display: flex; align-items: flex-start; gap: 10px; padding: 11px 0; border-top: 1px solid var(--dh-line); font-size: 13.5px; }
  .emp-history li:first-child { border-top: 0; padding-top: 4px; }
  .emp-history li svg { flex-shrink: 0; margin-top: 2px; color: var(--dh-success); }
  .emp-history li strong { display: block; font-weight: 600; color: var(--dh-ink); }
  .emp-history li span { color: var(--dh-muted); }
  .emp-empty { margin: 0; font-size: 13.5px; color: var(--dh-muted); }

  .emp-skel { height: 120px; border-radius: var(--dh-radius-lg); background: var(--dh-paper-2); }
  .emp-error { display: flex; align-items: flex-start; gap: 10px; margin: 0; padding: 12px 14px; border-radius: var(--dh-radius); background: var(--dh-crisis-50); color: #9b1c14; font-size: 14px; }
  .emp-error svg { flex-shrink: 0; margin-top: 2px; }
  .emp-error button { margin-left: 6px; border: 0; background: none; font: inherit; font-weight: 600; color: inherit; text-decoration: underline; cursor: pointer; }
`,ra=(a,r)=>a===r?"/survey":`/survey/${a}`;function ta({form:a,timeZone:r,current:t,defaultKey:s}){const i=he[a.status]||he.inactive,o=i.icon,l=a.status==="cooldown"?Math.min(1,Math.max(0,(a.cooldownDays-a.daysUntilEligible)/a.cooldownDays)):0;return e.jsxs("li",{className:"emp-status-item",children:[e.jsxs("div",{className:"emp-status-top",children:[e.jsx("strong",{children:a.name}),e.jsxs("span",{className:`emp-chip emp-chip--${i.tone}`,children:[e.jsx(o,{size:12,"aria-hidden":"true"}),i.label]})]}),a.status==="cooldown"&&e.jsxs("div",{className:"emp-wait",children:[e.jsxs("strong",{children:["Next submission: ",J(a.nextEligibleDate)]}),e.jsxs("span",{children:["Available again in ",a.daysUntilEligible," ",a.daysUntilEligible===1?"day":"days"]}),e.jsx("div",{className:"emp-wait-bar",role:"progressbar","aria-label":`${a.name}: days until it opens again`,"aria-valuemin":0,"aria-valuemax":a.cooldownDays,"aria-valuenow":a.cooldownDays-a.daysUntilEligible,children:e.jsx("div",{style:{width:`${Math.round(l*100)}%`}})})]}),e.jsxs("dl",{className:"emp-meta",children:[e.jsxs("div",{children:[e.jsx("dt",{children:"How often"}),e.jsx("dd",{children:a.recurrence==="once"?"Once":`Every ${a.cooldownDays} days`})]}),e.jsxs("div",{children:[e.jsx("dt",{children:"Last submitted"}),e.jsx("dd",{children:a.lastSubmittedAt?ne(a.lastSubmittedAt,r):"Not yet"})]})]}),!t&&a.status==="available"&&e.jsx(K,{to:ra(a.key,s),className:"emp-open",children:"Open this survey →"})]})}function ia({data:a,error:r,onRetry:t,currentKey:s}){return r?e.jsxs("div",{className:"emp-side",children:[e.jsx("style",{children:se}),e.jsxs("p",{className:"emp-error",role:"alert",children:[e.jsx(O,{size:16,"aria-hidden":"true"}),e.jsxs("span",{children:[r.message,e.jsx("button",{type:"button",onClick:t,children:"Try again"})]})]})]}):a?e.jsxs("div",{className:"emp-side",children:[e.jsx("style",{children:se}),e.jsxs("section",{className:"emp-panel","aria-labelledby":"emp-status-title",children:[e.jsxs("h2",{id:"emp-status-title",children:[e.jsx(Q,{size:17,"aria-hidden":"true"}),"Your feedback status"]}),e.jsx("p",{children:"Each survey can be submitted on its own schedule."}),a.forms.length===0?e.jsx("p",{className:"emp-empty",children:"There are no surveys open for you right now."}):e.jsx("ul",{className:"emp-status-list",children:a.forms.map(i=>e.jsx(ta,{form:i,timeZone:a.timeZone,current:i.key===s,defaultKey:a.defaultForm},i.key))})]}),e.jsxs("section",{className:"emp-panel","aria-labelledby":"emp-history-title",children:[e.jsxs("h2",{id:"emp-history-title",children:[e.jsx(Oe,{size:17,"aria-hidden":"true"}),"Your submissions"]}),e.jsx("p",{children:"Only you and authorised Dove Health administrators can see these."}),a.history.length===0?e.jsx("p",{className:"emp-empty",children:"You haven't submitted a survey yet."}):e.jsx("ul",{className:"emp-history",children:a.history.map(i=>e.jsxs("li",{children:[e.jsx(X,{size:16,"aria-hidden":"true"}),e.jsxs("span",{children:[e.jsx("strong",{children:i.formName}),"Submitted ",ne(i.submittedAt,a.timeZone,!0)]})]},i.id))})]})]}):e.jsxs("div",{className:"emp-side",role:"status","aria-label":"Loading your feedback status",children:[e.jsx("style",{children:se}),e.jsx("div",{className:"emp-skel"}),e.jsx("div",{className:"emp-skel"})]})}const V=a=>Array.isArray(a)?a.length>0:typeof a=="string"?a.trim()!=="":a!=null,W=`
  /* Sticks under the portal's sticky header (its height is --ep-sticky-top). */
  .esv-progress { position: sticky; top: var(--ep-sticky-top, 76px); z-index: 20; border-bottom: 1px solid var(--dh-line); background: rgba(255, 255, 255, 0.94); backdrop-filter: blur(10px); }
  .esv-progress-inner { display: flex; align-items: center; gap: 14px; padding-block: 10px; }
  .esv-progress-bar { flex: 1; height: 6px; overflow: hidden; border-radius: 999px; background: var(--dh-line); }
  .esv-progress-bar > div { height: 100%; border-radius: inherit; background: var(--dh-brand); transition: width 0.5s var(--dh-ease-out); }
  .esv-progress-label { font-size: 13px; font-weight: 600; color: var(--dh-muted); white-space: nowrap; }
  .esv-embedded .esv-progress { margin: 0 0 20px; border: 1px solid var(--dh-line); border-radius: var(--dh-radius); }
  .esv-embedded .esv-progress-inner { padding-inline: 14px; }
  .esv-embedded .esv-state { max-width: none; margin: 0; box-shadow: var(--dh-shadow-xs); }
  .esv-embedded .esv-state h2 { font-size: clamp(1.4rem, 1.2rem + 0.8vw, 1.8rem); }

  .esv-back { display: inline-flex; align-items: center; gap: 8px; margin-bottom: 28px; font-size: 14.5px; font-weight: 600; color: var(--dh-brand); text-decoration: none; }
  .esv-back:hover { text-decoration: underline; text-underline-offset: 4px; }
  .esv-verified { display: inline-flex; align-items: center; gap: 8px; margin: 0 0 28px; padding: 8px 14px; border-radius: 999px; background: var(--dh-sky-50); font-size: 13.5px; font-weight: 600; color: var(--dh-brand); }

  .esv-q { margin: 0 0 18px; padding: clamp(20px, 3vw, 30px); border: 1px solid var(--dh-line); border-radius: var(--dh-radius-lg); background: #fff; transition: border-color 0.3s; }
  .esv-q.is-answered { border-color: #bfe0cc; }
  .esv-q.has-error { border-color: rgba(180, 35, 24, 0.5); }
  .esv-q legend { display: contents; }
  .esv-q-cat { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; font-size: 12.5px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--dh-dove); }
  .esv-q-num { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: var(--dh-brand); font-size: 12px; letter-spacing: 0; color: #fff; transition: background-color 0.3s; }
  .esv-q.is-answered .esv-q-num { background: var(--dh-success); }
  .esv-q-prompt { margin: 0; font-size: clamp(1.05rem, 1rem + 0.3vw, 1.2rem); font-weight: 600; line-height: 1.45; color: var(--dh-ink); }
  .esv-q-prompt .req { color: var(--dh-crisis); }
  .esv-q-prompt .opt { margin-left: 8px; font-size: 12.5px; font-weight: 500; color: var(--dh-muted); }
  .esv-q-help { margin: 6px 0 0; font-size: 14px; color: var(--dh-muted); }
  .esv-q-body { margin-top: 18px; }

  .esv-rating { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; }
  .esv-opt { position: relative; }
  .esv-opt input { position: absolute; opacity: 0; width: 1px; height: 1px; }
  .esv-rate {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
    min-height: 64px; padding: 8px 4px; border: 1px solid var(--dh-line-strong); border-radius: var(--dh-radius);
    background: #fff; cursor: pointer; text-align: center; transition: border-color 0.2s, background-color 0.2s, color 0.2s, transform 0.2s var(--dh-ease-out);
  }
  .esv-rate strong { font-size: 20px; color: var(--dh-ink); }
  .esv-rate small { font-size: 11.5px; line-height: 1.25; color: var(--dh-muted); }
  .esv-rate:hover { border-color: var(--dh-brand); }
  .esv-opt input:checked + .esv-rate { border-color: var(--dh-brand); background: var(--dh-brand); transform: translateY(-1px); }
  .esv-opt input:checked + .esv-rate strong, .esv-opt input:checked + .esv-rate small { color: #fff; }
  .esv-opt input:focus-visible + .esv-rate, .esv-opt input:focus-visible + .esv-choice { outline: 2px solid var(--dh-brand); outline-offset: 2px; }
  .esv-scale-ends { display: flex; justify-content: space-between; margin-top: 8px; font-size: 12.5px; color: var(--dh-muted); }
  @media (max-width: 520px) { .esv-rate small { display: none; } .esv-rate { min-height: 52px; } }

  .esv-choices { display: grid; gap: 8px; }
  @media (min-width: 640px) { .esv-choices--multi { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  .esv-choice {
    display: flex; align-items: center; gap: 12px; min-height: 50px; padding: 10px 14px;
    border: 1px solid var(--dh-line-strong); border-radius: var(--dh-radius); background: #fff; cursor: pointer;
    font-size: 15px; color: var(--dh-ink-2); transition: border-color 0.2s, background-color 0.2s;
  }
  .esv-choice:hover { border-color: var(--dh-brand); }
  .esv-choice .box { display: grid; place-items: center; flex-shrink: 0; width: 20px; height: 20px; border: 1.5px solid var(--dh-line-strong); border-radius: 50%; color: #fff; transition: background-color 0.2s, border-color 0.2s; }
  .esv-choices--multi .esv-choice .box { border-radius: 5px; }
  .esv-opt input:checked + .esv-choice { border-color: var(--dh-brand); background: var(--dh-sky-50); color: var(--dh-ink); font-weight: 600; }
  .esv-opt input:checked + .esv-choice .box { border-color: var(--dh-brand); background: var(--dh-brand); }

  .esv-field-error { display: flex; align-items: center; gap: 6px; margin: 12px 0 0; font-size: 13.5px; font-weight: 500; color: var(--dh-crisis); }

  .esv-panel { margin: 0 0 18px; padding: clamp(20px, 3vw, 28px); border: 1px solid var(--dh-line); border-radius: var(--dh-radius-lg); background: #fff; }
  .esv-panel.has-error { border-color: rgba(180, 35, 24, 0.5); }
  .esv-panel label.title { display: block; margin-bottom: 10px; font-size: 1.05rem; font-weight: 600; color: var(--dh-ink); }
  .esv-notice { display: flex; gap: 10px; margin: 0 0 18px; padding: 14px 16px; border-radius: var(--dh-radius); background: var(--dh-paper); font-size: 14px; line-height: 1.6; color: var(--dh-ink-2); }
  .esv-notice svg { flex-shrink: 0; margin-top: 2px; color: var(--dh-dove); }
  .esv-privacy { margin: 0 0 14px; font-size: 14px; line-height: 1.65; color: var(--dh-ink-2); }
  .esv-consent { display: flex; align-items: flex-start; gap: 10px; font-size: 15px; font-weight: 500; color: var(--dh-ink); cursor: pointer; }
  .esv-consent input { width: 20px; height: 20px; margin-top: 1px; accent-color: var(--dh-brand); }
  .esv-submit { width: 100%; min-height: 56px; font-size: 16px; }
  .esv-submit-note { margin: 12px 0 0; text-align: center; font-size: 13px; color: var(--dh-muted); }
  .esv-alert { display: flex; align-items: flex-start; gap: 10px; margin: 0 0 18px; padding: 14px 16px; border-radius: var(--dh-radius); background: var(--dh-crisis-50); font-size: 14.5px; color: #9b1c14; }
  .esv-alert svg { flex-shrink: 0; margin-top: 2px; }

  .esv-state { max-width: 620px; margin: 0 auto; padding: clamp(32px, 5vw, 52px); border: 1px solid var(--dh-line); border-radius: var(--dh-radius-lg); background: #fff; text-align: center; animation: dh-rise 0.8s var(--dh-ease-out) both; }
  .esv-state-icon { display: grid; place-items: center; width: 64px; height: 64px; margin: 0 auto 22px; border-radius: 50%; background: var(--dh-brand); color: #fff; }
  .esv-state-icon--ok { background: var(--dh-success); }
  .esv-state h2 { margin-bottom: 12px; }
  .esv-state p { margin: 0 0 12px; font-size: 16px; line-height: 1.65; color: var(--dh-ink-2); }
  .esv-state .next { margin: 18px 0 26px; padding: 14px 16px; border-radius: var(--dh-radius); background: var(--dh-paper); color: var(--dh-ink); }
  @media (prefers-reduced-motion: reduce) { .esv-state { animation: none; } .esv-progress-bar > div, .esv-rate { transition: none; } }
`;function na({q:a,index:r,value:t,onChange:s,error:i}){const o=`esv-q-${a.id}`,l=V(t);return e.jsxs("fieldset",{id:o,className:`esv-q${l?" is-answered":""}${i?" has-error":""}`,"aria-describedby":i?`${o}-err`:void 0,children:[e.jsxs("legend",{children:[e.jsxs("span",{className:"esv-q-cat",children:[e.jsx("span",{className:"esv-q-num","aria-hidden":"true",children:l?e.jsx(pe,{size:14,strokeWidth:3}):r}),a.category]}),e.jsxs("p",{className:"esv-q-prompt",children:[a.prompt,a.required?e.jsx("span",{className:"req","aria-label":"required",children:" *"}):e.jsx("span",{className:"opt",children:"Optional"})]})]}),a.helpText&&e.jsx("p",{className:"esv-q-help",children:a.helpText}),e.jsxs("div",{className:"esv-q-body",children:[a.type==="rating"&&e.jsxs(e.Fragment,{children:[e.jsx("div",{className:"esv-rating",role:"radiogroup","aria-label":a.prompt,children:[1,2,3,4,5].map(c=>e.jsxs("label",{className:"esv-opt",children:[e.jsx("input",{type:"radio",name:o,value:c,checked:t===c,onChange:()=>s(c),"aria-label":`${c} — ${a.ratingLabels?.[c-1]||""}`}),e.jsxs("span",{className:"esv-rate",children:[e.jsx("strong",{children:c}),e.jsx("small",{children:a.ratingLabels?.[c-1]})]})]},c))}),e.jsxs("div",{className:"esv-scale-ends","aria-hidden":"true",children:[e.jsxs("span",{children:["1 · ",a.ratingLabels?.[0]]}),e.jsxs("span",{children:["5 · ",a.ratingLabels?.[4]]})]})]}),(a.type==="single_choice"||a.type==="multi_choice")&&e.jsx("div",{className:`esv-choices${a.type==="multi_choice"?" esv-choices--multi":""}`,role:a.type==="single_choice"?"radiogroup":"group","aria-label":a.prompt,children:a.options.map(c=>{const v=a.type==="multi_choice",u=v?(t||[]).includes(c.value):t===c.value;return e.jsxs("label",{className:"esv-opt",children:[e.jsx("input",{type:v?"checkbox":"radio",name:o,value:c.value,checked:u,onChange:()=>s(v?u?(t||[]).filter(N=>N!==c.value):[...t||[],c.value]:c.value)}),e.jsxs("span",{className:"esv-choice",children:[e.jsx("span",{className:"box","aria-hidden":"true",children:u&&e.jsx(pe,{size:13,strokeWidth:3})}),c.label]})]},c.value)})}),a.type==="text"&&e.jsx("textarea",{className:"dh-input",rows:4,maxLength:2e3,value:t||"",onChange:c=>s(c.target.value),"aria-label":a.prompt})]}),i&&e.jsxs("p",{id:`${o}-err`,className:"esv-field-error",role:"alert",children:[e.jsx(O,{size:14,"aria-hidden":"true"}),i]})]})}const oa={to:"/",label:"Back to the employee portal"};function la({formKey:a,onSessionEnded:r,embedded:t=!1,backTo:s=oa,onSubmitted:i}){const o=s?e.jsxs(K,{to:s.to,className:"esv-back",children:[e.jsx(Te,{size:16,"aria-hidden":"true"})," ",s.label]}):null,[l,c]=n.useState({loading:!0,error:null,data:null}),[v,u]=n.useState({}),[N,T]=n.useState(""),[b,B]=n.useState(!1),[y,w]=n.useState({answers:{}}),[j,S]=n.useState(!1),[C,_]=n.useState(null),[E,d]=n.useState(null),m=n.useCallback(async()=>{c({loading:!0,error:null,data:null});try{const h=await L(`/forms/${encodeURIComponent(a)}`);c({loading:!1,error:null,data:h}),document.title=`${h.form.name} · Dove Health`}catch(h){if(h.status===401||h.data?.code==="EMPLOYEE_DISABLED")return r(h.data?.code);c({loading:!1,error:h,data:null})}},[a,r]);n.useEffect(()=>{m()},[m]);const $=n.useMemo(()=>l.data?.questions||[],[l.data]),A=$.filter(h=>h.required),P=A.filter(h=>V(v[h.id])).length,ee=A.length?Math.round(P/A.length*100):0;function ae(h,z){u(g=>({...g,[h]:z})),y.answers?.[h]&&w(g=>({...g,answers:{...g.answers,[h]:void 0}}))}function R(h){const z=$.find(Y=>h.answers?.[Y.id]),g=document.getElementById(z?`esv-q-${z.id}`:h.consent?"esv-consent":"");g&&(g.scrollIntoView({behavior:"smooth",block:"center"}),(g.querySelector("input,textarea")||g).focus({preventScroll:!0}))}async function q(h){h.preventDefault(),_(null);const z={answers:{}};for(const g of A)V(v[g.id])||(z.answers[g.id]="Please answer this question.");if(b||(z.consent="Please confirm you have read the privacy notice."),w(z),Object.keys(z.answers).length||z.consent)return R(z);S(!0);try{const g=await L(`/forms/${encodeURIComponent(a)}/submissions`,{method:"POST",body:{answers:Object.fromEntries(Object.entries(v).filter(([,Y])=>V(Y))),comment:N,consent:!0}});d(g),i?.(g),window.scrollTo({top:0,behavior:"smooth"})}catch(g){if(g.status===401||g.data?.code==="EMPLOYEE_DISABLED")return r(g.data?.code);if(g.errors?.answers){const Y={answers:g.errors.answers,consent:g.errors.consent};w(Y),R(Y)}_(g)}finally{S(!1)}}const f=l.data?.form,U=e.jsx(He,{breadcrumb:`Dove Health > Employee > ${f?.name||"Survey"}`,title:f?.name||"Employee survey",children:f?.description||void 0}),p=h=>t?e.jsxs("div",{className:"employee-survey esv-embedded",children:[e.jsx("style",{children:W}),h]}):e.jsxs("div",{className:"employee-survey",children:[e.jsx("style",{children:W}),U,e.jsx("section",{className:"dh-section dh-section--tight dh-section--paper",children:e.jsx("div",{className:"dh-container dh-container--narrow",children:h})})]});if(l.loading)return p(e.jsx("p",{role:"status",className:"esv-privacy",children:"Loading the survey…"}));if(l.error)return p(e.jsxs(e.Fragment,{children:[o,e.jsxs("p",{className:"esv-alert",role:"alert",children:[e.jsx(O,{size:16,"aria-hidden":"true"}),l.error.message]})]}));const{privacyNotice:k,sensitiveConcernsNotice:x,thankYouMessage:D,timeZone:F}=l.data;if(E)return p(e.jsxs("div",{className:"esv-state",role:"status",children:[e.jsx("span",{className:"esv-state-icon esv-state-icon--ok","aria-hidden":"true",children:e.jsx(X,{size:30})}),e.jsx("h2",{className:"dh-h2",children:"Thank you. Your survey was received."}),e.jsx("p",{children:E.thankYouMessage||D}),E.form?.nextEligibleDate&&e.jsxs("p",{className:"next",children:["You can submit the ",f.name," again from ",e.jsx("strong",{children:J(E.form.nextEligibleDate)}),"."]}),o]}));if(f.status!=="available"){const h={cooldown:"You've already submitted this survey",completed:"You've completed this survey",not_open:"This survey isn't open yet",closed:"This survey has closed"};return p(e.jsxs("div",{className:"esv-state",children:[e.jsx("span",{className:"esv-state-icon","aria-hidden":"true",children:e.jsx(Q,{size:30})}),e.jsx("h2",{className:"dh-h2",children:h[f.status]||"This survey isn't available"}),f.status==="cooldown"&&e.jsxs("p",{children:["Thank you for your submission on ",ne(f.lastSubmittedAt,F),". It opens again on"," ",e.jsx("strong",{children:J(f.nextEligibleDate)})," — in ",f.daysUntilEligible," ",f.daysUntilEligible===1?"day":"days","."]}),o]}))}const I=e.jsx("div",{className:"esv-progress",children:e.jsxs("div",{className:`${t?"":"dh-container dh-container--narrow "}esv-progress-inner`,children:[e.jsx("div",{className:"esv-progress-bar",role:"progressbar","aria-label":"Required questions answered","aria-valuemin":0,"aria-valuemax":A.length,"aria-valuenow":P,children:e.jsx("div",{style:{width:`${ee}%`}})}),e.jsxs("span",{className:"esv-progress-label",children:[P," of ",A.length," answered"]})]})}),le=e.jsxs(e.Fragment,{children:[o,t&&I,e.jsxs("p",{className:"esv-verified",children:[e.jsx($e,{size:14,"aria-hidden":"true"})," Submitted with your verified Dove Health account"]}),e.jsxs("form",{onSubmit:q,noValidate:!0,children:[$.map((h,z)=>e.jsx(na,{q:h,index:z+1,value:v[h.id],onChange:g=>ae(h.id,g),error:y.answers?.[h.id]},h.id)),e.jsxs("div",{className:"esv-panel",children:[e.jsxs("label",{className:"title",htmlFor:"esv-comment",children:["Anything else you'd like to share? ",e.jsx("span",{className:"esv-q-help",children:"(optional)"})]}),e.jsx("textarea",{id:"esv-comment",className:"dh-input",rows:4,maxLength:l.data.commentMaxLength||3e3,value:N,onChange:h=>T(h.target.value)})]}),x&&e.jsxs("p",{className:"esv-notice",children:[e.jsx(Ue,{size:17,"aria-hidden":"true"}),e.jsx("span",{children:x})]}),e.jsxs("div",{id:"esv-consent",className:`esv-panel${y.consent?" has-error":""}`,children:[k&&e.jsx("p",{className:"esv-privacy",children:k}),e.jsxs("label",{className:"esv-consent",children:[e.jsx("input",{type:"checkbox",checked:b,onChange:h=>B(h.target.checked)}),"I have read the privacy notice."]}),y.consent&&e.jsxs("p",{className:"esv-field-error",role:"alert",children:[e.jsx(O,{size:14,"aria-hidden":"true"}),y.consent]})]}),C&&!Object.keys(C.errors||{}).length&&e.jsxs("p",{className:"esv-alert",role:"alert",children:[e.jsx(O,{size:16,"aria-hidden":"true"}),C.message]}),e.jsx("button",{type:"submit",className:"dh-btn dh-btn--primary esv-submit",disabled:j,"aria-busy":j,children:j?"Sending…":"Submit survey"}),e.jsx("p",{className:"esv-submit-note",children:f.recurrence==="once"?"This survey can be submitted once.":`You can submit this survey once every ${f.cooldownDays} days.`})]})]});return t?e.jsxs("div",{className:"employee-survey esv-embedded",children:[e.jsx("style",{children:W}),le]}):e.jsxs("div",{className:"employee-survey",children:[e.jsx("style",{children:W}),U,I,e.jsx("section",{className:"dh-section dh-section--tight dh-section--paper",children:e.jsx("div",{className:"dh-container dh-container--narrow",children:le})})]})}const da=["image/jpeg","image/png","image/webp"],pa=2*1024*1024,me=/^[\p{L}\p{M}][\p{L}\p{M}' .-]*$/u,ca=/^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/(in|pub|company)\/[A-Za-z0-9\-_%.]{2,100}\/?(\?[^\s#]*)?$/,ie=["firstName","lastName","dateOfBirth","designation","about","linkedinUrl"],ha=`
  .ep-avatar { display: grid; place-items: center; flex-shrink: 0; overflow: hidden; border-radius: 50%; background: var(--dh-sky-50); color: var(--dh-brand); font-weight: 700; letter-spacing: 0.02em; }
  .ep-avatar img { display: block; width: 100%; height: 100%; object-fit: cover; }

  .epp { display: grid; gap: 20px; }
  .epp-card { border: 1px solid var(--dh-line); border-radius: var(--dh-radius-lg); background: #fff; box-shadow: var(--dh-shadow-xs); }
  .epp-head { display: flex; flex-wrap: wrap; align-items: center; gap: 20px; padding: clamp(20px, 3vw, 28px); border-bottom: 1px solid var(--dh-line); }
  .epp-head-text { flex: 1; min-width: 200px; }
  .epp-head-text h2 { margin: 0; font-size: 1.35rem; line-height: 1.3; color: var(--dh-ink); }
  .epp-head-text p { margin: 4px 0 0; font-size: 14.5px; color: var(--dh-ink-2); }
  .epp-verified { display: inline-flex; align-items: center; gap: 6px; margin-top: 10px; padding: 4px 10px; border-radius: 999px; background: var(--dh-success-50); font-size: 12.5px; font-weight: 600; color: var(--dh-success); overflow-wrap: anywhere; }
  .epp-verified svg { flex-shrink: 0; }
  .epp-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 40px; padding: 0 16px; border: 1px solid var(--dh-line-strong); border-radius: var(--dh-radius); background: #fff; font-family: var(--dh-font-sans); font-size: 14px; font-weight: 600; color: var(--dh-ink); cursor: pointer; transition: border-color 0.2s, background-color 0.2s; }
  .epp-btn:hover { border-color: var(--dh-ink); background: var(--dh-paper); }
  .epp-btn:disabled { opacity: 0.6; cursor: default; }
  .epp-btn--primary { border-color: var(--dh-brand); background: var(--dh-brand); color: #fff; }
  .epp-btn--primary:hover { border-color: var(--dh-ink); background: var(--dh-ink); }
  .epp-btn--danger { color: #9b1c14; }

  .epp-details { display: grid; grid-template-columns: minmax(0, 1fr); margin: 0; padding: 4px clamp(20px, 3vw, 28px) 12px; }
  @media (min-width: 720px) { .epp-details { grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 32px; } }
  .epp-details > div { padding: 14px 0; border-bottom: 1px solid var(--dh-line); }
  .epp-details > div.wide { grid-column: 1 / -1; border-bottom: 0; }
  .epp-details dt { font-size: 12.5px; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; color: var(--dh-muted); }
  .epp-details dd { margin: 4px 0 0; font-size: 15px; line-height: 1.6; color: var(--dh-ink); overflow-wrap: anywhere; white-space: pre-line; }
  .epp-details dd.empty { color: var(--dh-muted); font-style: italic; }
  .epp-details a { display: inline-flex; align-items: center; gap: 6px; color: var(--dh-brand); font-weight: 600; }

  .epp-form { padding: clamp(20px, 3vw, 28px); }
  .epp-photo { display: flex; flex-wrap: wrap; align-items: center; gap: 16px 20px; padding-bottom: 22px; margin-bottom: 22px; border-bottom: 1px solid var(--dh-line); }
  .epp-photo-actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .epp-photo-hint { flex-basis: 100%; margin: 0; font-size: 13px; color: var(--dh-muted); }
  .epp-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; }
  @media (min-width: 720px) { .epp-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .epp-grid .wide { grid-column: 1 / -1; } }
  .epp-grid .dh-input { min-height: 46px; }
  .epp-grid textarea.dh-input { min-height: 120px; }
  .epp-grid .dh-input[aria-invalid="true"] { border-color: var(--dh-crisis); }
  .epp-grid .dh-input[readonly] { background: var(--dh-paper); color: var(--dh-ink-2); cursor: not-allowed; }
  .epp-help { margin: 0; font-size: 12.5px; color: var(--dh-muted); }
  .epp-help--row { display: flex; justify-content: space-between; gap: 12px; }
  .epp-err { display: flex; align-items: flex-start; gap: 6px; margin: 0; font-size: 13px; font-weight: 500; line-height: 1.45; color: var(--dh-crisis); }
  .epp-err svg { flex-shrink: 0; margin-top: 2px; }
  .epp-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; margin-top: 24px; padding-top: 20px; border-top: 1px solid var(--dh-line); }
  .epp-alert { display: flex; align-items: flex-start; gap: 10px; margin: 0 0 18px; padding: 12px 14px; border-radius: var(--dh-radius); background: var(--dh-crisis-50); font-size: 14px; color: #9b1c14; }
  .epp-alert svg { flex-shrink: 0; margin-top: 2px; }
  .epp-loading { padding: 28px; font-size: 15px; color: var(--dh-muted); }
`;function ma(a){const r=String(a||"").trim().split(/\s+/).filter(Boolean);return r.length?((r[0][0]||"")+(r.length>1?r[r.length-1][0]:"")).toUpperCase():""}function je({name:a,src:r,size:t=36}){const[s,i]=n.useState(null),o=r&&s!==r,l=ma(a);return e.jsx("span",{className:"ep-avatar",style:{width:t,height:t,fontSize:Math.round(t*.38)},"aria-hidden":"true",children:o?e.jsx("img",{src:r,alt:"",width:t,height:t,onError:()=>i(r)}):l||e.jsx(fe,{size:Math.round(t*.55)})})}const we=()=>{const a=new Date;return`${a.getFullYear()}-${String(a.getMonth()+1).padStart(2,"0")}-${String(a.getDate()).padStart(2,"0")}`};function ua(a){const r={};return a.firstName.trim()?me.test(a.firstName.trim())||(r.firstName="Use letters, spaces, apostrophes, hyphens or periods."):r.firstName="Enter your first name.",a.lastName.trim()?me.test(a.lastName.trim())||(r.lastName="Use letters, spaces, apostrophes, hyphens or periods."):r.lastName="Enter your last name.",a.dateOfBirth&&(/^\d{4}-\d{2}-\d{2}$/.test(a.dateOfBirth)?a.dateOfBirth>we()&&(r.dateOfBirth="Date of birth can't be in the future."):r.dateOfBirth="Enter a valid date."),a.linkedinUrl.trim()&&!ca.test(a.linkedinUrl.trim())&&(r.linkedinUrl="Enter your LinkedIn profile address, e.g. https://www.linkedin.com/in/your-name"),a.about.length>1e3&&(r.about="Keep this to 1,000 characters or fewer."),a.designation.length>100&&(r.designation="Keep this to 100 characters or fewer."),r}const ue=a=>Object.fromEntries(ie.map(r=>[r,a?.[r]||""]));function xa(a){return new Promise((r,t)=>{const s=new FileReader;s.onload=()=>r(s.result),s.onerror=()=>t(s.error),s.readAsDataURL(a)})}function M({id:a,label:r,error:t,help:s,wide:i,children:o}){return e.jsxs("div",{className:`dh-field${i?" wide":""}`,children:[e.jsx("label",{className:"dh-label",htmlFor:a,children:r}),o,s,t&&e.jsxs("p",{id:`${a}-err`,className:"epp-err",role:"alert",children:[e.jsx(O,{size:13,"aria-hidden":"true"}),t]})]})}function ga({onSessionEnded:a,onProfileChange:r,notify:t}){const[s,i]=n.useState(null),[o,l]=n.useState(null),[c,v]=n.useState(!1),[u,N]=n.useState(ue(null)),[T,b]=n.useState({}),[B,y]=n.useState(null),[w,j]=n.useState(!1),[S,C]=n.useState(null),_=n.useRef(null),E=n.useRef(null),d=n.useCallback(p=>p.status===401||p.status===403?(a(p.data?.code),!0):!1,[a]),m=n.useCallback(async()=>{l(null);try{const p=await L("/profile");i(p.profile)}catch(p){d(p)||l(p)}},[d]);n.useEffect(()=>{document.title="My Profile · Dove Health",m()},[m]),n.useEffect(()=>{c&&E.current?.focus()},[c]);function $(){N(ue(s)),b({}),y(null),C(null),v(!0)}function A(){v(!1),b({}),y(null),C(null)}function P(p,k){N(x=>({...x,[p]:k})),T[p]&&b(x=>({...x,[p]:void 0}))}async function ee(p){const k=p.target.files?.[0];if(p.target.value="",!!k){if(b(x=>({...x,photo:void 0})),!da.includes(k.type))return b(x=>({...x,photo:"Choose a JPEG, PNG or WebP image."}));if(k.size>pa)return b(x=>({...x,photo:"Photos must be 2 MB or smaller."}));try{C({file:k,preview:await xa(k)})}catch{b(x=>({...x,photo:"We couldn't read that file."}))}}}async function ae(p){p.preventDefault(),y(null);const k=ua(u);if(b(k),Object.keys(k).length){document.getElementById(`epp-${Object.keys(k)[0]}`)?.focus();return}j(!0);let x=s;try{const D={...u,firstName:u.firstName.trim(),lastName:u.lastName.trim(),designation:u.designation.trim(),linkedinUrl:u.linkedinUrl.trim()};if(x=(await L("/profile",{method:"PUT",body:D})).profile,S?.file){const F=new FormData;F.append("photo",S.file),x=(await L("/profile/photo",{method:"POST",body:F})).profile}else S?.remove&&s.photoUrl&&(x=(await L("/profile/photo",{method:"DELETE"})).profile);i(x),r?.({displayName:x.displayName,photoUrl:x.photoUrl}),v(!1),C(null),t?.({title:"Profile updated",detail:"Your changes have been saved."})}catch(D){if(d(D))return;x!==s&&(i(x),r?.({displayName:x.displayName,photoUrl:x.photoUrl}));const F=D.errors||{};Object.keys(F).length?(b(Object.fromEntries(Object.entries(F).filter(([I])=>ie.includes(I)))),ie.some(I=>F[I])||y(D.message)):["PHOTO_TOO_LARGE","INVALID_IMAGE","BAD_UPLOAD","NO_FILE"].includes(D.data?.code)||D.status===413?(b(I=>({...I,photo:D.message})),y("Your details were saved, but the photo wasn't uploaded.")):y(D.message)}finally{j(!1)}}if(o)return e.jsxs("p",{className:"epp-alert",role:"alert",children:[e.jsx(O,{size:16,"aria-hidden":"true"}),e.jsxs("span",{children:[o.message," ",e.jsx("button",{type:"button",className:"epp-btn",style:{minHeight:30,marginLeft:8},onClick:m,children:"Try again"})]})]});if(!s)return e.jsx("div",{className:"epp-card",children:e.jsx("p",{className:"epp-loading",role:"status",children:"Loading your profile…"})});const R=S?.preview||(S?.remove?null:s.photoUrl),q=c&&`${u.firstName} ${u.lastName}`.trim()||s.displayName,f=p=>T[p],U=p=>({"aria-invalid":f(p)?"true":void 0,"aria-describedby":f(p)?`epp-${p}-err`:void 0});return e.jsx("div",{className:"epp",children:e.jsxs("div",{className:"epp-card",children:[e.jsxs("div",{className:"epp-head",children:[e.jsx(je,{name:q,src:R,size:88}),e.jsxs("div",{className:"epp-head-text",children:[e.jsx("h2",{children:q}),e.jsx("p",{children:s.designation||"Dove Health team member"}),e.jsxs("span",{className:"epp-verified",children:[e.jsx(ge,{size:14,"aria-hidden":"true"}),s.email]})]}),!c&&e.jsxs("button",{type:"button",className:"epp-btn",onClick:$,children:[e.jsx(Ae,{size:15,"aria-hidden":"true"}),"Edit Profile"]})]}),c?e.jsxs("form",{className:"epp-form",onSubmit:ae,noValidate:!0,children:[B&&e.jsxs("p",{className:"epp-alert",role:"alert",children:[e.jsx(O,{size:16,"aria-hidden":"true"}),B]}),e.jsxs("div",{className:"epp-photo",children:[e.jsxs("div",{className:"epp-photo-actions",children:[e.jsxs("button",{type:"button",className:"epp-btn",onClick:()=>_.current?.click(),children:[e.jsx(Fe,{size:15,"aria-hidden":"true"}),R?"Change photo":"Upload photo"]}),R&&e.jsxs("button",{type:"button",className:"epp-btn epp-btn--danger",onClick:()=>C(s.photoUrl?{remove:!0}:null),children:[e.jsx(Ie,{size:15,"aria-hidden":"true"}),"Remove"]}),e.jsx("input",{ref:_,type:"file",accept:"image/jpeg,image/png,image/webp",hidden:!0,onChange:ee,"aria-label":"Profile photo"})]}),e.jsx("p",{className:"epp-photo-hint",children:"JPEG, PNG or WebP, up to 2 MB. Photo changes are saved with Save Changes."}),f("photo")&&e.jsxs("p",{className:"epp-err",role:"alert",children:[e.jsx(O,{size:13,"aria-hidden":"true"}),f("photo")]})]}),e.jsxs("div",{className:"epp-grid",children:[e.jsx(M,{id:"epp-firstName",label:"First name",error:f("firstName"),children:e.jsx("input",{ref:E,id:"epp-firstName",className:"dh-input",autoComplete:"given-name",maxLength:60,value:u.firstName,onChange:p=>P("firstName",p.target.value),required:!0,...U("firstName")})}),e.jsx(M,{id:"epp-lastName",label:"Last name",error:f("lastName"),children:e.jsx("input",{id:"epp-lastName",className:"dh-input",autoComplete:"family-name",maxLength:60,value:u.lastName,onChange:p=>P("lastName",p.target.value),required:!0,...U("lastName")})}),e.jsx(M,{id:"epp-email",label:"Company email",help:e.jsxs("p",{className:"epp-help",style:{display:"flex",alignItems:"center",gap:6},children:[e.jsx(Z,{size:12,"aria-hidden":"true"})," Verified by Google. It can't be changed here."]}),children:e.jsx("input",{id:"epp-email",className:"dh-input",value:s.email,readOnly:!0,"aria-readonly":"true"})}),e.jsx(M,{id:"epp-dateOfBirth",label:"Date of birth",error:f("dateOfBirth"),children:e.jsx("input",{id:"epp-dateOfBirth",type:"date",className:"dh-input",max:we(),min:"1900-01-01",value:u.dateOfBirth,onChange:p=>P("dateOfBirth",p.target.value),...U("dateOfBirth")})}),e.jsx(M,{id:"epp-designation",label:"Designation",error:f("designation"),children:e.jsx("input",{id:"epp-designation",className:"dh-input",autoComplete:"organization-title",maxLength:100,placeholder:"e.g. Licensed Clinical Social Worker",value:u.designation,onChange:p=>P("designation",p.target.value),...U("designation")})}),e.jsx(M,{id:"epp-linkedinUrl",label:"LinkedIn URL",error:f("linkedinUrl"),children:e.jsx("input",{id:"epp-linkedinUrl",type:"url",inputMode:"url",className:"dh-input",maxLength:300,placeholder:"https://www.linkedin.com/in/your-name",value:u.linkedinUrl,onChange:p=>P("linkedinUrl",p.target.value),...U("linkedinUrl")})}),e.jsx(M,{id:"epp-about",label:"About me",wide:!0,error:f("about"),help:e.jsxs("p",{className:"epp-help epp-help--row",children:[e.jsx("span",{children:"A short introduction about yourself."}),e.jsxs("span",{children:[u.about.length," / 1000"]})]}),children:e.jsx("textarea",{id:"epp-about",className:"dh-input",rows:5,maxLength:1e3,value:u.about,onChange:p=>P("about",p.target.value),...U("about")})})]}),e.jsxs("div",{className:"epp-actions",children:[e.jsx("button",{type:"button",className:"epp-btn",onClick:A,disabled:w,children:"Cancel"}),e.jsx("button",{type:"submit",className:"epp-btn epp-btn--primary",disabled:w,"aria-busy":w,children:w?"Saving…":"Save Changes"})]})]}):e.jsxs("dl",{className:"epp-details",children:[e.jsxs("div",{children:[e.jsx("dt",{children:"First name"}),e.jsx("dd",{children:s.firstName||e.jsx("span",{className:"empty",children:"Not added"})})]}),e.jsxs("div",{children:[e.jsx("dt",{children:"Last name"}),e.jsx("dd",{children:s.lastName||e.jsx("span",{className:"empty",children:"Not added"})})]}),e.jsxs("div",{children:[e.jsx("dt",{children:"Company email"}),e.jsx("dd",{children:s.email})]}),e.jsxs("div",{children:[e.jsx("dt",{children:"Date of birth"}),e.jsx("dd",{className:s.dateOfBirth?"":"empty",children:s.dateOfBirth?J(s.dateOfBirth,{weekday:!1}):"Not added"})]}),e.jsxs("div",{children:[e.jsx("dt",{children:"Designation"}),e.jsx("dd",{className:s.designation?"":"empty",children:s.designation||"Not added"})]}),e.jsxs("div",{children:[e.jsx("dt",{children:"LinkedIn"}),e.jsx("dd",{className:s.linkedinUrl?"":"empty",children:s.linkedinUrl?e.jsxs("a",{href:s.linkedinUrl,target:"_blank",rel:"noopener noreferrer nofollow",children:["View LinkedIn profile ",e.jsx(ve,{size:13,"aria-hidden":"true"})]}):"Not added"})]}),e.jsxs("div",{className:"wide",children:[e.jsx("dt",{children:"About me"}),e.jsx("dd",{className:s.about?"":"empty",children:s.about||"Not added"})]})]})]})})}const fa=`
  .ep-toast-region { position: fixed; right: 20px; bottom: 20px; z-index: 60; display: grid; gap: 10px; width: min(380px, calc(100vw - 32px)); pointer-events: none; }
  @media (max-width: 640px) { .ep-toast-region { right: 16px; bottom: 16px; } }
  .ep-toast {
    display: flex; align-items: flex-start; gap: 12px; padding: 14px 14px 14px 16px;
    border: 1px solid var(--dh-line); border-left: 3px solid var(--dh-success); border-radius: var(--dh-radius);
    background: #fff; box-shadow: 0 12px 32px -16px rgba(15, 37, 64, 0.35); pointer-events: auto;
    animation: ep-toast-in 0.25s var(--dh-ease-out) both;
  }
  .ep-toast > svg { flex-shrink: 0; margin-top: 1px; color: var(--dh-success); }
  .ep-toast-text { flex: 1; min-width: 0; font-size: 14px; line-height: 1.45; color: var(--dh-ink-2); }
  .ep-toast-text strong { display: block; font-size: 14.5px; color: var(--dh-ink); }
  .ep-toast-text span { display: block; overflow-wrap: anywhere; }
  .ep-toast-close { display: grid; place-items: center; flex-shrink: 0; width: 28px; height: 28px; margin: -4px -4px 0 0; border: 0; border-radius: 6px; background: none; color: var(--dh-muted); cursor: pointer; }
  .ep-toast-close:hover { background: var(--dh-paper); color: var(--dh-ink); }
  @keyframes ep-toast-in { from { opacity: 0; transform: translateY(8px); } }
  @media (prefers-reduced-motion: reduce) { .ep-toast { animation: none; } }
`;function va({toast:a,onDismiss:r,duration:t=3500}){return n.useEffect(()=>{if(!a)return;const s=setTimeout(r,t);return()=>clearTimeout(s)},[a,r,t]),e.jsx("div",{className:"ep-toast-region",role:"status","aria-live":"polite",children:a&&e.jsxs("div",{className:"ep-toast","data-testid":"ep-toast",children:[e.jsx(X,{size:18,"aria-hidden":"true"}),e.jsxs("p",{className:"ep-toast-text",style:{margin:0},children:[e.jsx("strong",{children:a.title}),a.detail&&e.jsx("span",{children:a.detail})]}),e.jsx("button",{type:"button",className:"ep-toast-close",onClick:r,"aria-label":"Dismiss notification",children:e.jsx(_e,{size:15,"aria-hidden":"true"})})]},a.id)})}const ba=`
  .emp-forms-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
  }

  @media (min-width: 900px) { .emp-forms-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

  .emp-card {
    display: flex;
    gap: 24px;
    padding: clamp(20px, 2.6vw, 28px);
    border: 1px solid var(--dh-line);
    border-radius: var(--dh-radius-lg);
    background: #fff;
    box-shadow: var(--dh-shadow-xs);
    transition: border-color 0.2s, box-shadow 0.2s;
  }
  .emp-card:hover { border-color: var(--dh-line-strong); box-shadow: var(--dh-shadow-sm); }

  .emp-card-body { display: flex; flex: 1; min-width: 0; flex-direction: column; align-items: flex-start; }

  .emp-card-body .emp-card-icon { color: var(--dh-dove); margin-bottom: 14px; }
  .emp-card-body h3 { font-size: 1.15rem; }

  .emp-card-body p {
    margin: 8px 0 22px;
    font-size: 15px;
    line-height: 1.65;
    color: var(--dh-ink-2);
  }

  .emp-card-body .dh-btn { margin-top: auto; min-height: 44px; padding: 0 18px; font-size: 14px; }

  .emp-qr { display: flex; flex-direction: column; align-items: center; gap: 10px; flex-shrink: 0; }

  .emp-qr-frame { padding: 8px; border: 1px solid var(--dh-line); border-radius: var(--dh-radius); background: #fff; }

  .emp-qr-svg { display: block; width: 124px; height: 124px; }

  .emp-qr-caption {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--dh-muted);
  }

  @media (max-width: 520px) {
    .emp-card { flex-direction: column; }
    .emp-qr { align-self: stretch; padding-top: 18px; border-top: 1px solid var(--dh-line); }
  }

  .emp-note {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    margin: 32px 0 0;
    padding: 18px 0 0;
    border-top: 1px solid var(--dh-line);
    font-size: 14.5px;
    line-height: 1.65;
    color: var(--dh-ink-2);
  }

  .emp-note svg { flex-shrink: 0; margin-top: 2px; color: var(--dh-dove); }

  .emp-signout {
    display: inline-flex; align-items: center; gap: 8px; min-height: 36px; padding: 0 12px;
    border: 1px solid var(--dh-line-strong); border-radius: var(--dh-radius); background: #fff;
    font-family: var(--dh-font-sans); font-size: 14px; font-weight: 600; color: var(--dh-ink); cursor: pointer;
    transition: border-color 0.2s, background-color 0.2s;
  }
  .emp-signout:hover { border-color: var(--dh-ink); background: var(--dh-paper); }
  .emp-signout:disabled { opacity: 0.6; cursor: default; }
  .emp-forms-loading { padding: 24px 0; font-size: 15px; color: var(--dh-muted); }

  .emp-status { min-height: calc(100vh - var(--dh-header-h)); display: grid; place-items: center; padding: 48px var(--dh-gutter); background: var(--dh-paper); text-align: center; }
  .emp-status p { display: flex; align-items: center; gap: 10px; margin: 0; font-size: 15px; color: var(--dh-ink-2); }
  .emp-status button { margin-left: 6px; border: 0; background: none; font: inherit; font-weight: 600; color: var(--dh-brand); text-decoration: underline; cursor: pointer; }

  /* Employee portal layout (employee.dovehealthservices.com) */
  .employee-portal { --ep-header-h: 64px; --ep-nav-h: 48px; --ep-sticky-top: var(--ep-header-h); }
  .employee-portal.is-signed-in { --ep-sticky-top: calc(var(--ep-header-h) + var(--ep-nav-h)); }
  .ep-header { position: sticky; top: 0; z-index: 40; border-bottom: 1px solid var(--dh-line); background: rgba(255, 255, 255, 0.97); backdrop-filter: blur(12px); }
  .ep-header-inner { display: flex; align-items: center; justify-content: space-between; gap: 16px; height: var(--ep-header-h); }
  .ep-brand { display: flex; align-items: center; gap: 12px; color: inherit; text-decoration: none; }
  .ep-brand img { display: block; height: 38px; width: auto; }
  .ep-pill { padding: 4px 10px; border: 1px solid var(--dh-line); border-radius: 999px; background: var(--dh-paper); font-size: 11px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: var(--dh-dove); white-space: nowrap; }
  .ep-user { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .ep-user-id { display: flex; align-items: center; gap: 10px; min-width: 0; padding: 4px 8px 4px 4px; border-radius: 999px; color: inherit; text-decoration: none; transition: background-color 0.2s; }
  .ep-user-id:hover { background: var(--dh-paper); }
  .ep-user-name { max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 14px; font-weight: 600; color: var(--dh-ink); }

  .ep-nav-rule { border-top: 1px solid var(--dh-line); }
  .ep-nav ul { display: flex; gap: 4px; height: var(--ep-nav-h); margin: 0 -14px; padding: 0; list-style: none; overflow-x: auto; scrollbar-width: none; }
  .ep-nav ul::-webkit-scrollbar { display: none; }
  .ep-nav a {
    position: relative; display: inline-flex; align-items: center; gap: 8px; height: 100%; padding: 0 14px;
    font-size: 14px; font-weight: 600; color: var(--dh-muted); text-decoration: none; white-space: nowrap; transition: color 0.2s;
  }
  .ep-nav a::after { content: ""; position: absolute; left: 10px; right: 10px; bottom: -1px; height: 2px; border-radius: 2px 2px 0 0; background: transparent; transition: background-color 0.2s; }
  .ep-nav a:hover { color: var(--dh-ink); }
  .ep-nav a.active { color: var(--dh-brand); }
  .ep-nav a.active::after { background: var(--dh-brand); }
  .ep-nav a:focus-visible { outline: 2px solid var(--dh-brand); outline-offset: -4px; border-radius: 6px; }

  .ep-main { min-height: calc(100vh - 160px); background: var(--dh-paper); }
  .ep-page { padding-block: clamp(24px, 4vw, 40px) clamp(40px, 6vw, 64px); }
  .ep-page-head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 8px 24px; margin-bottom: 24px; }
  .ep-page-head h1 { margin: 0; font-family: var(--dh-font-serif, inherit); font-size: clamp(1.6rem, 1.3rem + 1vw, 2.1rem); line-height: 1.2; color: var(--dh-ink); }
  .ep-page-head p { max-width: 640px; margin: 6px 0 0; font-size: 15px; line-height: 1.6; color: var(--dh-ink-2); }
  .ep-narrow { max-width: 880px; }

  .ep-feedback { display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; align-items: start; }
  @media (min-width: 1024px) {
    .ep-feedback { grid-template-columns: minmax(0, 1fr) 340px; }
    .ep-feedback-side { position: sticky; top: calc(var(--ep-sticky-top) + 16px); }
  }
  .ep-footer { border-top: 1px solid var(--dh-line); background: #fff; }
  .ep-footer-inner { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px 24px; padding-block: 22px; font-size: 13px; color: var(--dh-muted); }
  .ep-footer strong { color: var(--dh-ink); }
  .ep-signout-error { margin: 0; padding: 10px 14px; border-radius: var(--dh-radius); background: var(--dh-crisis-50); font-size: 13.5px; color: #9b1c14; }
  @media (max-width: 760px) { .ep-user-name { display: none; } .ep-user-id { padding: 0; } }
  @media (max-width: 640px) {
    .employee-portal { --ep-header-h: 58px; }
    .ep-pill { display: none; }
    .ep-brand img { height: 34px; }
    .ep-nav ul { gap: 0; margin: 0 calc(-1 * var(--dh-gutter, 16px)); }
    .ep-nav a { flex: 1 0 auto; justify-content: center; padding: 0 12px; }
  }
  @media (max-width: 380px) { .emp-signout span { display: none; } }
`;function oe({title:a,children:r}){return e.jsx("div",{className:"ep-page-head",children:e.jsxs("div",{children:[e.jsx("h1",{children:a}),r&&e.jsx("p",{children:r})]})})}function ya({forms:a}){return e.jsxs("div",{className:"dh-container ep-page",children:[e.jsx(oe,{title:"Digital Forms",children:"Staff forms and intake documents. Each form opens in a new tab; scanning its code loads the same form on a phone or tablet — useful when completing paperwork with a client."}),!a&&e.jsx("p",{className:"emp-forms-loading",role:"status",children:"Loading forms…"}),e.jsx("div",{className:"emp-forms-grid",children:(a||[]).map(r=>e.jsxs("article",{className:"emp-card",children:[e.jsxs("div",{className:"emp-card-body",children:[e.jsx(be,{className:"emp-card-icon",size:24,strokeWidth:1.6,"aria-hidden":"true"}),e.jsx("h3",{className:"dh-h3",children:r.title}),e.jsx("p",{children:r.description}),e.jsxs("a",{href:r.url,target:"_blank",rel:"noopener noreferrer",className:"dh-btn dh-btn--primary",children:["Open form",e.jsx(ve,{size:15})]})]}),e.jsxs("div",{className:"emp-qr",children:[e.jsx("div",{className:"emp-qr-frame",children:e.jsx(Ze,{value:r.url,title:`QR code for ${r.title}`})}),e.jsxs("span",{className:"emp-qr-caption",children:[e.jsx(Re,{size:12}),"Scan to open"]})]})]},r.id))}),e.jsxs("p",{className:"emp-note",children:[e.jsx(Ye,{size:18,"aria-hidden":"true"}),e.jsx("span",{children:"Forms are hosted externally and open outside this site. Follow Dove Health's privacy procedures when handling completed paperwork."})]})]})}const ja="dove_employee_access",wa=a=>new Promise(r=>setTimeout(r,a));function xe({onSessionEnded:a}){const{key:r}=De(),[t,s]=n.useState({data:null,error:null}),i=n.useCallback(()=>{s(l=>({...l,error:null})),L("/forms").then(l=>s({data:l,error:null})).catch(l=>l.status===401||l.status===403?a(l.data?.code):s({data:null,error:l}))},[a]);n.useEffect(()=>{i()},[i]);const o=r||t.data?.defaultForm||(t.error?"employee-feedback":null);return e.jsxs("div",{className:"dh-container ep-page",children:[e.jsx(oe,{title:"Feedback",children:"Tell us how things are going at Dove Health. Your feedback is linked to your verified account, and only you and authorised administrators can see your submissions."}),e.jsxs("div",{className:"ep-feedback",children:[e.jsx("div",{children:o?e.jsx(la,{formKey:o,embedded:!0,backTo:r?{to:"/survey",label:"Back to Feedback"}:null,onSessionEnded:a,onSubmitted:i},o):e.jsx("p",{className:"emp-forms-loading",role:"status",children:"Loading the survey…"})}),e.jsx("aside",{className:"ep-feedback-side","aria-label":"Your feedback status and history",children:e.jsx(ia,{data:t.data,error:t.error,onRetry:i,currentKey:o})})]})]})}function ka(a){return e.jsxs("div",{className:"dh-container ep-page ep-narrow",children:[e.jsx(oe,{title:"My Profile",children:"Keep your details up to date. Only you can view and edit your profile."}),e.jsx(ga,{...a})]})}const Na=[{to:"/",label:"Digital Forms",icon:be,end:!0},{to:"/survey",label:"Feedback",icon:Be},{to:"/profile",label:"My Profile",icon:fe}];function La(){const[a]=ke(),r=Ne(),{pathname:t}=Ee(),[s,i]=n.useState({status:"loading"}),[o,l]=n.useState(null),[c,v]=n.useState({busy:!1,error:null}),[u,N]=n.useState(null),T=n.useRef(!1),b=n.useCallback(d=>N({id:Date.now(),...d}),[]),B=n.useCallback(()=>N(null),[]),y=n.useCallback(async()=>{try{sessionStorage.removeItem(ja)}catch{}try{if(!(await L("/config")).enabled)return i({status:"signed-out",enabled:!1});try{const m=await L("/me");G(m.csrfToken),i({status:"signed-in",employee:m.employee})}catch(m){if(m.status===401||m.status===403)G(null),i({status:"signed-out",enabled:!0,notice:m.data?.code==="EMPLOYEE_DISABLED"?"disabled":null});else throw m}}catch(d){i({status:"error",error:d})}},[]);n.useEffect(()=>{y();const d=m=>{m.persisted&&(l(null),i({status:"loading"}),y())};return window.addEventListener("pageshow",d),()=>window.removeEventListener("pageshow",d)},[y]),n.useEffect(()=>{let d=document.querySelector('meta[name="robots"]');d||(d=document.createElement("meta"),d.name="robots",document.head.appendChild(d)),d.content="noindex, nofollow"},[]);const w=n.useCallback(d=>{G(null),l(null),i({status:"signed-out",enabled:!0,notice:d==="EMPLOYEE_DISABLED"?"disabled":"expired"}),r("/",{replace:!0})},[r]),j=s.status==="signed-in",S=a.get("signed_in")==="1";n.useEffect(()=>{if(!S||s.status==="loading")return;if(j&&!T.current){T.current=!0;const $=s.employee.givenName||String(s.employee.name||"").trim().split(/\s+/)[0];b({title:$?`Welcome, ${$}!`:"Welcome!"})}const d=new URLSearchParams(a);d.delete("signed_in");const m=d.toString();r({pathname:t,search:m?`?${m}`:""},{replace:!0})},[S,j,s,a,t,r,b]);const C=n.useCallback(d=>i(m=>m.status==="signed-in"?{...m,employee:{...m.employee,...d}}:m),[]);n.useEffect(()=>{!j||o||L("/resources").then(d=>l(d.forms)).catch(d=>{d.status===401||d.status===403?w(d.data?.code):l([])})},[j,o,w]),n.useEffect(()=>{j&&t==="/"&&(document.title="Digital Forms · Employee portal · Dove Health"),s.status==="signed-out"&&(document.title="Employee portal · Sign in · Dove Health")},[j,t,s.status]),qe(`${s.status}-${t}-${o?o.length:"none"}`);async function _(){v({busy:!0,error:null});for(let d=0;;d+=1)try{await L("/auth/logout",{method:"POST",body:{}});break}catch(m){if(m.status===401)break;if((m.status===0||m.status===502||m.status===503||m.status===504)&&d<3){await wa(1500*(d+1));continue}v({busy:!1,error:"We couldn't sign you out because the server didn't respond. You're still signed in — please try again."});return}v({busy:!1,error:null}),N(null),G(null),l(null),i({status:"signed-out",enabled:!0,notice:"signed_out"}),r("/",{replace:!0})}let E;return s.status==="loading"?E=e.jsx("div",{className:"emp-status",children:e.jsx("p",{role:"status",children:"Checking your sign-in…"})}):s.status==="error"?E=e.jsx("div",{className:"emp-status",children:e.jsxs("p",{role:"alert",children:[e.jsx(O,{size:18,"aria-hidden":"true"}),s.error.message,e.jsx("button",{type:"button",onClick:y,children:"Try again"})]})}):s.status==="signed-out"?E=e.jsx(sa,{error:a.get("error"),notice:s.notice,enabled:s.enabled}):E=e.jsxs(Se,{children:[e.jsx(H,{index:!0,element:e.jsx(ya,{forms:o})}),e.jsx(H,{path:"survey",element:e.jsx(xe,{onSessionEnded:w})}),e.jsx(H,{path:"survey/:key",element:e.jsx(xe,{onSessionEnded:w})}),e.jsx(H,{path:"profile",element:e.jsx(ka,{onSessionEnded:w,onProfileChange:C,notify:b})}),e.jsx(H,{path:"*",element:e.jsx(Ce,{to:"/",replace:!0})})]}),e.jsxs("div",{className:`employee-portal${j?" is-signed-in":""}`,children:[e.jsx("style",{children:ba+ha+fa}),e.jsx(Ge,{}),e.jsx("a",{href:"#main",className:"dh-visually-hidden",children:"Skip to content"}),e.jsxs("header",{className:"ep-header",children:[e.jsxs("div",{className:"dh-container ep-header-inner",children:[e.jsxs(K,{to:"/",className:"ep-brand","aria-label":"Dove Health employee portal — home",children:[e.jsx("img",{src:We,alt:"Dove Health",width:3951,height:1864}),e.jsx("span",{className:"ep-pill",children:"Employee portal"})]}),j&&e.jsxs("div",{className:"ep-user",children:[e.jsxs(K,{to:"/profile",className:"ep-user-id",title:s.employee.email,"aria-label":`My Profile — ${s.employee.displayName||s.employee.name}`,children:[e.jsx(je,{name:s.employee.displayName||s.employee.name,src:s.employee.photoUrl,size:34}),e.jsx("span",{className:"ep-user-name",children:s.employee.displayName||s.employee.name})]}),e.jsxs("button",{type:"button",className:"emp-signout",onClick:_,disabled:c.busy,"aria-busy":c.busy,children:[e.jsx(Me,{size:16,"aria-hidden":"true"}),e.jsx("span",{children:c.busy?"Signing out…":"Sign out"})]})]})]}),j&&e.jsx("div",{className:"ep-nav-rule",children:e.jsx("nav",{className:"ep-nav dh-container","aria-label":"Employee portal",children:e.jsx("ul",{children:Na.map(d=>{const m=d.icon;return e.jsx("li",{children:e.jsxs(ze,{to:d.to,end:d.end,children:[e.jsx(m,{size:16,"aria-hidden":"true"}),d.label]})},d.to)})})})}),c.error&&e.jsx("div",{className:"dh-container",style:{paddingBottom:12},children:e.jsx("p",{className:"ep-signout-error",role:"alert",children:c.error})})]}),e.jsx("main",{id:"main",className:"ep-main dh-main",style:{paddingTop:0},children:e.jsx("div",{className:"dh-route",children:E},t)}),e.jsx(va,{toast:u,onDismiss:B}),e.jsx(Ve,{}),e.jsx("footer",{className:"ep-footer",children:e.jsxs("div",{className:"dh-container ep-footer-inner",children:[e.jsxs("span",{children:["© ",new Date().getFullYear()," Dove Healthcare Services, LLC · For Dove Health staff only"]}),e.jsx("a",{href:Ke,style:{color:"inherit"},children:"dovehealthservices.com"})]})})]})}export{La as default};
