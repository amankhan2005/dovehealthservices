import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { LockKeyhole } from "lucide-react";
import { api, csrf, onReauthRequired, onUnauthorised } from "../lib/api";
import { Button, ErrorState, Field, Modal } from "../components/ui";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

const ANON = { status: "anon", user: null, permissions: [], policy: {}, notice: null };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const policyFrom = (d) => ({
  twoFactorRequired: !!d.twoFactorPolicy,
  twoFactorSetupRequired: !!d.twoFactorSetupRequired,
  reauthMinutes: d.reauthMinutes,
  sessionIdleMinutes: d.sessionIdleMinutes,
  sessionHours: d.sessionHours,
  passwordChangeRequired: !!d.passwordChangeRequired,
});

// Asks for the password before each sensitive action (full contact details, contact
// exports, admin accounts). The API answers with a one-time token for that action only.
function ReauthDialog({ request, onDone }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await api.post("/auth/reauth", { password });
      onDone(res.reauthToken);
    } catch (err) {
      if (err.status === 423 || err.status === 401) return onDone(null, err);
      setError(err);
      setPassword("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={!!request} onClose={() => onDone(null)} size="sm" title="Confirm your password"
      description="Showing or exporting full contact details, permanently deleting records and changing admin or manager accounts need your password each time."
      footer={<><Button variant="secondary" onClick={() => onDone(null)}>Cancel</Button><Button type="submit" form="reauth-form" loading={busy}><LockKeyhole className="size-4" /> Confirm</Button></>}
    >
      <form id="reauth-form" onSubmit={submit} noValidate>
        <Field label="Password" error={error?.errors?.password}>
          {(p) => <input {...p} type="password" autoComplete="current-password" autoFocus className="input" value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        {error && !error.errors?.password && <div className="mt-3"><ErrorState error={error} compact /></div>}
      </form>
    </Modal>
  );
}

export function AuthProvider({ children }) {
  const [state, setState] = useState({ ...ANON, status: "loading" });
  const [reauth, setReauth] = useState(null);
  const pending = useRef(null);

  const clear = useCallback((notice = null) => {
    csrf.clear();
    setState({ ...ANON, notice });
  }, []);

  const apply = useCallback((d) => {
    csrf.set(d.csrfToken);
    setState({ status: "authed", user: d.user, permissions: d.permissions, policy: policyFrom(d), notice: null });
    return d.user;
  }, []);

  useEffect(() => {
    onUnauthorised(() => clear("Your session has ended. Please sign in again."));
    onReauthRequired(
      () =>
        new Promise((resolve) => {
          pending.current = resolve;
          setReauth({ at: Date.now() });
        })
    );
    // The session cookie is HttpOnly: ask the API whether we are signed in.
    api
      .get("/auth/me", { quiet: true })
      .then(apply)
      .catch(() => clear());
    // A page restored from the browser's back/forward cache shows its old state: ask the
    // server again, so a signed-out session never reappears through the Back button.
    const onPageShow = (e) => {
      if (e.persisted) api.get("/auth/me", { quiet: true }).then(apply).catch(() => clear());
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [apply, clear]);

  const finishReauth = useCallback(
    (token, err) => {
      pending.current?.(token || null);
      pending.current = null;
      setReauth(null);
      if (err) clear(err.status === 423 ? err.message : "Your session has ended. Please sign in again.");
    },
    [clear]
  );

  // Returns { twoFactor: { challenge } } when a code is needed, otherwise { user }.
  const login = useCallback(
    async (email, password) => {
      const d = await api.post("/auth/login", { email, password }, { auth: false });
      if (d.twoFactorRequired) return { twoFactor: { challenge: d.challenge } };
      return { user: apply(d) };
    },
    [apply]
  );

  const verifyTwoFactor = useCallback(
    async (challenge, code) => apply(await api.post("/auth/login/2fa", { challenge, code }, { auth: false })),
    [apply]
  );

  // Own password (also the mandatory first-login change). The server ends every session of
  // the account and returns a new one (new cookie + CSRF token), applied here.
  const changePassword = useCallback(
    async (currentPassword, newPassword, confirmPassword) => {
      try {
        return apply(await api.post("/auth/change-password", { currentPassword, newPassword, confirmPassword }));
      } catch (err) {
        // Too many wrong current passwords: the account is locked and the session has ended.
        if (err.status === 423) clear(err.message);
        throw err;
      }
    },
    [apply, clear]
  );

  // Sign-out ends the session ON THE SERVER before the dashboard is closed. Previously any
  // failure was ignored and only this page's state was cleared, so when the request
  // failed (e.g. 502/504 while the API was waking up behind the proxy) the session and
  // cookie survived and the next page load signed the admin straight back in.
  const [signOut, setSignOut] = useState({ busy: false, error: null });
  const logout = useCallback(async () => {
    setSignOut({ busy: true, error: null });
    for (let attempt = 0; ; attempt += 1) {
      try {
        await api.post("/auth/logout", {}, { quiet: true });
        break; // the server ended the session and cleared the cookie
      } catch (err) {
        if (err.status === 401) break; // no session on the server: already signed out
        if (err.status === 403 && err.data?.code === "CSRF_REJECTED" && attempt === 0) {
          // The page lost its CSRF token: fetch the session's token and try once more.
          try {
            const d = await api.get("/auth/me", { quiet: true });
            csrf.set(d.csrfToken);
            continue;
          } catch (meErr) {
            if (meErr.status === 401) break;
          }
        }
        const transient = err.status === 0 || err.status === 502 || err.status === 503 || err.status === 504;
        if (transient && attempt < 3) {
          await sleep(1500 * (attempt + 1)); // the API may be waking up
          continue;
        }
        setSignOut({ busy: false, error: "We couldn't sign you out because the server didn't respond. You're still signed in — please try again." });
        return false;
      }
    }
    setSignOut({ busy: false, error: null });
    clear("You have signed out.");
    return true;
  }, [clear]);

  const value = useMemo(
    () => ({
      ...state,
      login,
      verifyTwoFactor,
      changePassword,
      logout,
      signingOut: signOut.busy,
      signOutError: signOut.error,
      dismissSignOutError: () => setSignOut((x) => ({ ...x, error: null })),
      can: (p) => state.permissions.includes(p),
      setUser: (user) => setState((s) => ({ ...s, user, policy: { ...s.policy, twoFactorSetupRequired: s.policy.twoFactorRequired && !user.twoFactorEnabled } })),
    }),
    [state, login, verifyTwoFactor, changePassword, logout, signOut]
  );
  return (
    <AuthContext.Provider value={value}>
      {children}
      {reauth && <ReauthDialog request={reauth} onDone={finishReauth} />}
    </AuthContext.Provider>
  );
}
