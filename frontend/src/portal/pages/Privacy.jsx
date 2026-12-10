import { Link } from "react-router-dom";

const SECTIONS = [
  [
    "What we collect",
    "Your answers to the survey questions, any comments you choose to write, and your full name and email address. We do not ask for medical, diagnostic or treatment information, and we ask you not to include it.",
  ],
  [
    "Why we collect it",
    "To understand the experience of our employees and clients and to improve our workplace and services. Your name and email allow authorized staff to follow up on feedback when there is a reason to.",
  ],
  [
    "Who can see it",
    "Only authorized Dove Health HR and administrative staff can sign in to review feedback. Email addresses are stored encrypted and are masked in ordinary views; full contact details are available only to specifically authorized administrators, and every such access is recorded.",
  ],
  [
    "How it is protected",
    "Information is sent over an encrypted (HTTPS) connection and contact details are encrypted when stored. Access is limited to authorized Dove Health administrators, and their activity is logged.",
  ],
  [
    "Your feedback and your care",
    "If you receive services from Dove Health, the feedback you share is not part of your clinical record and will not affect the services you receive.",
  ],
  [
    "Sensitive or urgent concerns",
    "This portal is not monitored in real time. Employees should raise urgent or sensitive workplace concerns directly with HR or a supervisor. Clients with an urgent concern about their care should call our office at (410) 988-2335. If you are in crisis, call or text 988; in an emergency, call 911.",
  ],
];

export default function Privacy() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-14 sm:px-8 sm:py-20">
      <span className="eyebrow">Privacy</span>
      <h1 className="h-display text-[2.2rem] sm:text-[2.8rem]">How we handle your feedback</h1>
      <dl className="mt-10 border-t border-line">
        {SECTIONS.map(([title, text]) => (
          <div key={title} className="grid gap-2 border-b border-line py-6 sm:grid-cols-[220px_1fr] sm:gap-8">
            <dt className="text-[15px] font-semibold text-ink">{title}</dt>
            <dd className="m-0 text-[15px] leading-relaxed">{text}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-8 text-[13px] text-muted">
        {/* DRAFT: wording to be approved in Dove Health's privacy/compliance review before launch. */}
        <Link to="/survey" className="font-semibold text-brand underline underline-offset-4">
          Back to the surveys
        </Link>
      </p>
    </div>
  );
}
