// Security token + question for the appointment forms (checked on the server together with a
// hidden honeypot field and the time taken to fill in the form). If the request fails the
// form still works: it falls back to a local question and the server just sees no token.
import { useCallback, useEffect, useState } from "react";

export const HONEYPOT_FIELD = "website";

export function useFormToken(apiBase, form) {
  const [state, setState] = useState({ token: "", challenge: null });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let alive = true;
    fetch(`${apiBase}/api/appointment/form-token?form=${encodeURIComponent(form)}`, { headers: { Accept: "application/json" }, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (alive) setState(d?.token && d.challenge ? { token: d.token, challenge: d.challenge } : { token: "", challenge: null });
      })
      .catch(() => alive && setState({ token: "", challenge: null }));
    return () => {
      alive = false;
    };
  }, [apiBase, form, nonce]);

  const refresh = useCallback(() => setNonce((n) => n + 1), []);
  return { ...state, refresh };
}

// Visually hidden from people (and from screen readers and the tab order); bots that fill in
// every field fill it in.
export const honeypotStyle = { position: "absolute", left: "-10000px", top: "auto", width: 1, height: 1, overflow: "hidden" };
