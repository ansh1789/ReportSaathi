import React from "react";
import { Languages } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext.jsx";

export default function LanguageToggle({ compact = false }) {
  const { language, setLanguage } = useLanguage();

  return (
    <div
      className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium"
      role="group"
      aria-label="Language toggle"
    >
      {!compact && <Languages className="h-3.5 w-3.5 text-slate-500 mx-1.5" />}
      <button
        type="button"
        onClick={() => setLanguage("en")}
        className={`rounded-md px-2.5 py-1 transition ${
          language === "en"
            ? "bg-white text-teal-700 shadow-sm"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLanguage("hi")}
        className={`rounded-md px-2.5 py-1 font-hindi transition ${
          language === "hi"
            ? "bg-white text-teal-700 shadow-sm"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        हिंदी
      </button>
    </div>
  );
}
