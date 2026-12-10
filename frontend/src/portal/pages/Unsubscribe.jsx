import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, MailX } from "lucide-react";
import { api } from "../lib/api";
import { Button, ErrorState } from "../components/ui";

// "Unsubscribe from survey emails" link in every survey email. Confirmed with a button
// (not on page load), so email security scanners that open links can't unsubscribe anyone.
export default function Unsubscribe() {
  const [params] = useSearchParams();
  const token = params.get("t") || "";
  const [state, setState] = useState({ busy: false, done: false, error: null });

  async function confirm() {
    setState({ busy: true, done: false, error: null });
    try {
      await api.post("/public/unsubscribe", { t: token }, { auth: false });
      setState({ busy: false, done: true, error: null });
    } catch (error) {
      setState({ busy: false, done: false, error });
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-5 py-16 sm:px-8 sm:py-24">
      {state.done ? (
        <>
          <CheckCircle2 className="mb-6 size-12 text-success" aria-hidden="true" />
          <h1 className="h-display text-[2rem]">You're unsubscribed.</h1>
          <p className="mt-4 text-[16px]" role="status">Dove Health won't email you this survey again. You can still use the survey link at any time.</p>
        </>
      ) : (
        <>
          <MailX className="mb-6 size-12 text-dove" aria-hidden="true" />
          <h1 className="h-display text-[2rem]">Stop survey emails?</h1>
          <p className="mt-4 text-[16px]">You'll no longer receive emails asking you to complete this Dove Health survey.</p>
          {!token ? (
            <p className="mt-6 text-[15px] text-muted">This link is incomplete. Please use the unsubscribe link from the email.</p>
          ) : (
            <Button className="mt-8" loading={state.busy} onClick={confirm}>Unsubscribe</Button>
          )}
          {state.error && <div className="mt-6"><ErrorState error={state.error} compact /></div>}
        </>
      )}
      <p className="mt-10 text-[14px]"><Link to="/survey" className="font-semibold text-brand underline underline-offset-4">Back to Dove Health feedback</Link></p>
    </div>
  );
}
