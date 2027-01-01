import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  demoLoginUser,
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from "../api/authApi.js";
import { useLanguage } from "./LanguageContext.jsx";

const TOKEN_KEY = "reportsaathi_token";
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { setLanguage } = useLanguage();
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [authReady, setAuthReady] = useState(false);
  const setLanguageRef = useRef(setLanguage);
  setLanguageRef.current = setLanguage;

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_KEY, nextToken);
    setToken(nextToken);
    setUser(nextUser);
    if (nextUser?.preferredLanguage === "hi" || nextUser?.preferredLanguage === "en") {
      setLanguageRef.current(nextUser.preferredLanguage);
    }
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  // Hydrate saved session ONCE on app mount — never re-run when UI language changes
  useEffect(() => {
    let active = true;
    async function hydrate() {
      const savedToken = localStorage.getItem(TOKEN_KEY);
      if (!savedToken) {
        if (active) setAuthReady(true);
        return;
      }
      try {
        const { user: fetchedUser } = await getCurrentUser();
        if (active) {
          setUser(fetchedUser);
          // Only apply server preference if user has no explicit local toggle saved
          const hasLocalLang = localStorage.getItem("reportsaathi_lang");
          if (!hasLocalLang && fetchedUser?.preferredLanguage) {
            setLanguageRef.current(fetchedUser.preferredLanguage);
          }
        }
      } catch {
        if (active) clearSession();
      } finally {
        if (active) setAuthReady(true);
      }
    }
    hydrate();
    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(
    async (credentials) => {
      const data = await loginUser(credentials);
      persistSession(data.token, data.user);
      return data.user;
    },
    [persistSession]
  );

  const register = useCallback(
    async (payload) => {
      const data = await registerUser(payload);
      persistSession(data.token, data.user);
      return data.user;
    },
    [persistSession]
  );

  const demoLogin = useCallback(async () => {
    const data = await demoLoginUser();
    persistSession(data.token, data.user);
    return data.user;
  }, [persistSession]);

  const logout = useCallback(async () => {
    await logoutUser();
    clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      authReady,
      login,
      register,
      demoLogin,
      logout,
    }),
    [user, token, authReady, login, register, demoLogin, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
