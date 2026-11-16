import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import api, { setToken, setUnauthorizedHandler, tokenStore } from "../services/api.js";
import { adminApi, authApi } from "../services/adminApi.js";

const AuthContext = createContext(null);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};

// Turns a failed /admin/me into something a person can act on.
function adminCheckMessage(error) {
  const status = error?.response?.status;
  if (status === 403) return "This account does not have admin access.";
  if (status === 404) {
    return "The server does not have the admin API yet (GET /admin/me not found).";
  }
  if (error?.code === "ERR_NETWORK") {
    return "Cannot reach the server. Check VITE_API_BASE_URL and that the backend is running.";
  }
  return error?.response?.data?.message || "Could not verify admin access.";
}

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [booting, setBooting] = useState(() => !!tokenStore.get());

  const logout = useCallback(() => {
    setToken(null);
    setAdmin(null);
  }, []);

  // A 401 from any call ends the session.
  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Restore a session that survived a page reload (same tab only).
  useEffect(() => {
    if (!tokenStore.get()) {
      setBooting(false);
      return undefined;
    }
    let cancelled = false;
    setToken(tokenStore.get());
    adminApi
      .me()
      .then((res) => {
        if (!cancelled) setAdmin(res.data);
      })
      .catch(() => {
        if (!cancelled) logout();
      })
      .finally(() => {
        if (!cancelled) setBooting(false);
      });
    return () => {
      cancelled = true;
    };
  }, [logout]);

  const login = useCallback(
    async (email, password) => {
      const loginRes = await authApi.login(email.trim().toLowerCase(), password);
      const token = loginRes.data?.token;
      if (!token) throw new Error("The server did not return a token.");

      setToken(token);
      try {
        // Being able to log in is NOT enough: the backend must also confirm admin rights.
        const meRes = await adminApi.me();
        setAdmin(meRes.data);
      } catch (error) {
        setToken(null); // never keep a non-admin token around
        const wrapped = new Error(adminCheckMessage(error));
        wrapped.isAdminCheck = true;
        throw wrapped;
      }
    },
    []
  );

  const value = useMemo(
    () => ({ admin, booting, login, logout, api }),
    [admin, booting, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
