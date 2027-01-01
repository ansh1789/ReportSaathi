import React from "react";
import {
  EDUCATIONAL_DISCLAIMER,
  EDUCATIONAL_DISCLAIMER_HI,
} from "../../utils/constants.js";
import { useLanguage } from "../../context/LanguageContext.jsx";

export default function Footer() {
  const { isHindi } = useLanguage();

  return (
    <footer className="border-t border-slate-200 bg-white px-4 py-5 mt-auto">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
        <p className={`text-center sm:text-left max-w-3xl ${isHindi ? "font-hindi" : ""}`}>
          {isHindi ? EDUCATIONAL_DISCLAIMER_HI : EDUCATIONAL_DISCLAIMER}
        </p>
        <p className="shrink-0 font-medium text-slate-600">
          ReportSaathi &bull; Academic Demo (Synthetic Data Only)
        </p>
      </div>
    </footer>
  );
}
