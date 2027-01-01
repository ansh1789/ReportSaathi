import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    const saved = localStorage.getItem("reportsaathi_lang");
    return saved === "hi" ? "hi" : "en";
  });

  const setLanguage = useCallback((lang) => {
    const next = lang === "hi" ? "hi" : "en";
    setLanguageState(next);
    localStorage.setItem("reportsaathi_lang", next);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      const next = prev === "en" ? "hi" : "en";
      localStorage.setItem("reportsaathi_lang", next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      language,
      isHindi: language === "hi",
      setLanguage,
      toggleLanguage,
    }),
    [language, setLanguage, toggleLanguage]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
