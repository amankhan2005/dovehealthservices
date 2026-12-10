import { Link } from "react-router-dom";
import { ArrowRight, BriefcaseBusiness, HeartHandshake, LockKeyhole } from "lucide-react";

const CARDS = [
  {
    to: "/survey/employee",
    icon: BriefcaseBusiness,
    eyebrow: "For Dove Health staff",
    title: "Employee Feedback",
    text: "Share how things are going at work — your environment, support from your team, workload and communication.",
    time: "About 3 minutes",
  },
  {
    to: "/survey/client",
    icon: HeartHandshake,
    eyebrow: "For people we serve",
    title: "Share Your Feedback",
    text: "Tell us about the quality of our services, how our staff communicated, and how easy it was to get support.",
    time: "About 2 minutes",
  },
];

export default function Landing() {
  return (
    <>
      <section className="bg-paper">
        <div className="mx-auto max-w-5xl px-5 pb-14 pt-14 sm:px-8 sm:pb-20 sm:pt-20">
          <span className="eyebrow">Dove Health feedback</span>
          <h1 className="h-display max-w-[18ch] text-[2.4rem] sm:text-[3.4rem]">Your feedback helps us do better.</h1>
          <p className="mt-5 max-w-[56ch] text-[17px] leading-relaxed text-ink-2">
            Every response is read by our team and used to improve the workplace for our staff and the care we provide to the people we serve.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
        <h2 className="sr-only">Choose a survey</h2>
        <div className="grid gap-5 md:grid-cols-2">
          {CARDS.map(({ to, icon: Icon, eyebrow, title, text, time }) => (
            <Link
              key={to}
              to={to}
              className="group flex flex-col rounded-lg border border-line bg-white p-7 transition-colors hover:border-brand sm:p-8"
            >
              <Icon className="mb-6 size-7 text-dove" aria-hidden="true" />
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
