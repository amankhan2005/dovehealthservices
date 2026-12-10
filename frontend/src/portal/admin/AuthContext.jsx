import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { LockKeyhole } from "lucide-react";
import { api, csrf, onReauthRequired, onUnauthorised } from "../lib/api";
import { Button, ErrorState, Field, Modal } from "../components/ui";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

const ANON = { status: "anon", user: null, permissions: [], policy: {}, notice: null };
const policyFrom = (d) => ({
  twoFactorRequired: !!d.twoFactorPolicy,
  twoFactorSetupRequired: !!d.twoFactorSetupRequired,
  reauthMinutes: d.reauthMinutes,
  sessionIdleMinutes: d.sessionIdleMinutes,
  sessionHours: d.sessionHours,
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
      description="Showing or exporting full contact details and changing admin accounts need your password each time."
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

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      /* session may already be gone */
    }
    clear("You have signed out.");
  }, [clear]);

  const value = useMemo(
    () => ({
      ...state,
      login,
      verifyTwoFactor,
      logout,
      can: (p) => state.permissions.includes(p),
      setUser: (user) => setState((s) => ({ ...s, user, policy: { ...s.policy, twoFactorSetupRequired: s.policy.twoFactorRequired && !user.twoFactorEnabled } })),
    }),
    [state, login, verifyTwoFactor, logout]
  );
  return (
    <AuthContext.Provider value={value}>
      {children}
      {reauth && <ReauthDialog request={reauth} onDone={finishReauth} />}
    </AuthContext.Provider>
  );
}
