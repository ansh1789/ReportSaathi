import React, { useState } from "react";
import { Check, Copy, Stethoscope } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext.jsx";

export default function DoctorQuestionsCard({ questions = [] }) {
  const { isHindi } = useLanguage();
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (!questions.length || !navigator.clipboard) return;
    await navigator.clipboard.writeText(questions.map((q, i) => `${i + 1}. ${q}`).join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center">
            <Stethoscope className="h-4 w-4" />
          </div>
          <h3 className={`text-sm font-semibold text-slate-900 ${isHindi ? "font-hindi" : ""}`}>
            {isHindi ? "डॉक्टर से पूछने योग्य प्रश्न" : "Questions to Discuss With a Doctor"}
          </h3>
        </div>
        {questions.length > 0 && (
          <button
            type="button"
            onClick={handleCopy}
            className="btn-secondary py-1 px-2.5 text-xs shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" /> Copy
              </>
            )}
          </button>
        )}
      </div>

      {questions.length > 0 ? (
        <ul
          className={`space-y-2.5 text-sm text-slate-700 list-disc pl-5 ${
            isHindi ? "font-hindi" : ""
          }`}
        >
          {questions.map((q, idx) => (
            <li key={idx} className="leading-relaxed">
              {q}
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center">
          <p className={`text-xs text-slate-500 ${isHindi ? "font-hindi" : ""}`}>
            {isHindi
              ? "व्याख्या बनाने के बाद डॉक्टर से पूछने योग्य प्रश्न यहां दिखेंगे।"
              : "Generate an explanation to view helpful, non-diagnostic questions to discuss with a doctor."}
          </p>
        </div>
      )}
    </div>
  );
}
