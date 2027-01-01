import React from "react";
import { AlertTriangle } from "lucide-react";
import {
  EDUCATIONAL_DISCLAIMER,
  EDUCATIONAL_DISCLAIMER_HI,
} from "../../utils/constants.js";
import { useLanguage } from "../../context/LanguageContext.jsx";

export default function DemoBanner() {
  const { isHindi } = useLanguage();

  return (
    <div
      role="note"
      className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-950"
    >
      <div className="max-w-7xl mx-auto flex items-start sm:items-center justify-center gap-2 text-center">
        <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
        <p className={`leading-snug ${isHindi ? "font-hindi" : ""}`}>
          <span className="font-semibold uppercase tracking-wide mr-1.5 px-1.5 py-0.5 rounded bg-amber-200/80 text-amber-950 text-[10px]">
            {isHindi ? "डेमो मोड" : "Demo Mode"}
          </span>
          {isHindi ? EDUCATIONAL_DISCLAIMER_HI : EDUCATIONAL_DISCLAIMER}
        </p>
      </div>
    </div>
  );
}
