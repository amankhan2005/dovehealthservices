import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, onUnauthorised, tokenStore } from "../lib/api";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: tokenStore.get() ? "loading" : "anon", user: null, permissions: [], notice: null });

  const clear = useCallback((notice = null) => {
    tokenStore.clear();
    setState({ status: "anon", user: null, permissions: [], notice });
  }, []);

  useEffect(() => {
    onUnauthorised(() => clear("Your session has ended. Please sign in again."));
    if (!tokenStore.get()) return;
    api
      .get("/auth/me")
      .then((d) => setState({ status: "authed", user: d.user, permissions: d.permissions, notice: null }))
      .catch(() => clear());
  }, [clear]);

  const login = useCallback(async (email, password) => {
    const d = await api.post("/auth/login", { email, password }, { auth: false });
    tokenStore.set(d.token);
    setState({ status: "authed", user: d.user, permissions: d.permissions, notice: null });
    return d.user;
  }, []);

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
      logout,
      can: (p) => state.permissions.includes(p),
      setUser: (user) => setState((s) => ({ ...s, user })),
    }),
    [state, login, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
