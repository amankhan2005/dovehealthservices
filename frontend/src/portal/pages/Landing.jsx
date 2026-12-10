import { createElement } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BriefcaseBusiness, HeartHandshake, LockKeyhole } from "lucide-react";

const CARDS = [
  {
    to: "/survey/employee",
    icon: BriefcaseBusiness,
    tile: "from-[#0b4077] to-[#1f5f9e]",
    glow: "group-hover:shadow-[0_24px_48px_-24px_rgba(11,64,119,0.45)]",
    eyebrow: "For Dove Health staff",
    title: "Employee Feedback",
    text: "Share how things are going at work — your environment, support from your team, workload and communication.",
    time: "About 3 minutes",
  },
  {
    to: "/survey/client",
    icon: HeartHandshake,
    tile: "from-[#8a3f1c] to-[#b4592c]",
    glow: "group-hover:shadow-[0_24px_48px_-24px_rgba(180,89,44,0.45)]",
    eyebrow: "For people we serve",
    title: "Share Your Feedback",
    text: "Tell us about the quality of our services, how our staff communicated, and how easy it was to get support.",
    time: "About 2 minutes",
  },
];

export default function Landing() {
  return (
    <>
      <section className="relative overflow-hidden bg-linear-to-b from-[#e8f0f9] via-[#f7f5f0] to-white">
        <div className="anim-float pointer-events-none absolute -right-24 -top-28 size-96 rounded-full bg-[#9ec2e6]/45 blur-3xl" aria-hidden="true" />
        <div className="anim-float pointer-events-none absolute -bottom-32 -left-20 size-80 rounded-full bg-[#f3c6a8]/40 blur-3xl" style={{ animationDelay: "-5s" }} aria-hidden="true" />
        <div className="relative mx-auto max-w-5xl px-5 pb-14 pt-14 sm:px-8 sm:pb-20 sm:pt-20">
          <span className="anim-fade-up mb-4 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-[12px] font-semibold uppercase tracking-[0.12em] text-dove shadow-sm ring-1 ring-black/5">Dove Health feedback</span>
          <h1 className="h-display anim-fade-up max-w-[18ch] text-[2.5rem] sm:text-[3.6rem]" style={{ "--delay": "80ms" }}>Your feedback helps us do better.</h1>
          <p className="anim-fade-up mt-5 max-w-[56ch] text-[17px] leading-relaxed text-ink-2" style={{ "--delay": "160ms" }}>
            Every response is read by our team and used to improve the workplace for our staff and the care we provide to the people we serve.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
        <h2 className="sr-only">Choose a survey</h2>
        <div className="grid gap-5 md:grid-cols-2">
          {CARDS.map(({ to, icon, eyebrow, title, text, time, tile, glow }, i) => (
            <Link
              key={to}
              to={to}
              style={{ "--delay": `${260 + i * 110}ms` }}
              className={`anim-fade-up group flex flex-col rounded-3xl border border-line bg-white p-7 shadow-[0_1px_2px_rgba(15,37,64,0.05)] transition-all duration-300 hover:-translate-y-1 hover:border-transparent sm:p-8 ${glow}`}
            >
              <span className={`mb-6 grid size-13 place-items-center rounded-2xl bg-linear-to-br text-white shadow-md transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3 ${tile}`}>
                {createElement(icon, { className: "size-6", "aria-hidden": "true" })}
              </span>
              <span className="eyebrow mb-2">{eyebrow}</span>
              <span className="text-[1.5rem] font-semibold tracking-[-0.02em] text-ink">{title}</span>
              <span className="mt-3 text-[15.5px] leading-relaxed text-ink-2">{text}</span>
              <span className="mt-7 flex items-center justify-between border-t border-line pt-5 text-[14px]">
                <span className="text-muted">{time}</span>
                <span className="inline-flex items-center gap-2 font-semibold text-brand">
                  Start
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-10 flex items-start gap-3 border-t border-line pt-8 text-[14px] leading-relaxed text-muted">
          <LockKeyhole className="mt-0.5 size-4.5 shrink-0 text-dove" aria-hidden="true" />
          <p className="max-w-[70ch]">
            Your name and email are stored encrypted and shown only to authorized Dove Health staff. Please don't include medical or clinical details in your answers.{" "}
            <Link to="/survey/privacy" className="font-semibold text-brand underline underline-offset-4">
              How we handle your information
            </Link>
          </p>
        </div>
      </section>
    </>
  );
}
