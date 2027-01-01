import React from "react";
import { AlertCircle, AlertTriangle, BookOpen, Loader2, Sparkles } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { EDUCATIONAL_DISCLAIMER, EDUCATIONAL_DISCLAIMER_HI } from "../../utils/constants.js";
import LanguageToggle from "../common/LanguageToggle.jsx";
import StatusBadge from "../common/StatusBadge.jsx";

export default function ExplanationPanel({
  explanation = null,
  stale = false,
  loading = false,
  error = "",
  onGenerate,
  onRegenerate,
}) {
  const { isHindi } = useLanguage();

  return (
    <div className="card p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className={`text-sm font-semibold text-slate-900 ${isHindi ? "font-hindi" : ""}`}>
              {isHindi ? "सरल भाषा में शैक्षणिक व्याख्या" : "Plain-Language AI Explanation"}
            </h3>
            <p className="text-xs text-slate-500">
              Explains verified backend values via Gemini (never diagnoses)
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <LanguageToggle compact />
          {explanation ? (
            <button
              type="button"
              onClick={onRegenerate}
              disabled={loading}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Regenerate
            </button>
          ) : (
            <button
              type="button"
              onClick={onGenerate}
              disabled={loading}
              className="btn-primary py-1.5 px-3 text-xs"
            >
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {isHindi ? "व्याख्या बनाएं" : "Generate"}
            </button>
          )}
        </div>
      </div>

      {stale && explanation && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
          <span>
            This report was manually edited after the explanation was generated. Click{" "}
            <strong>Regenerate</strong> to update it with the corrected values.
          </span>
        </div>
      )}

      {explanation?.reviewNotice && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
          <span className={isHindi ? "font-hindi" : ""}>{explanation.reviewNotice}</span>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-8 flex flex-col items-center justify-center text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin text-teal-600 mb-2" />
          <p className={`text-xs ${isHindi ? "font-hindi" : ""}`}>
            {isHindi
              ? "Gemini से सरल हिंदी व्याख्या तैयार की जा रही है..."
              : "Generating educational explanation with Gemini..."}
          </p>
        </div>
      ) : explanation ? (
        <div className={`space-y-5 text-sm text-slate-700 ${isHindi ? "font-hindi" : ""}`}>
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">
              {isHindi ? "सारांश" : "Overview"}
            </p>
            <p className="leading-relaxed text-slate-800">{explanation.summary}</p>
          </div>

          {explanation.itemExplanations?.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {isHindi ? "प्रत्येक टेस्ट का अर्थ" : "Test-by-Test Notes"}
              </p>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                {explanation.itemExplanations.map((item, idx) => (
                  <div key={item.resultId || idx} className="p-3.5 bg-white space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">{item.testName}</span>
                      <StatusBadge status={item.statusFromBackend} />
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {item.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {explanation.glossary?.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5" />
                {isHindi ? "चिकित्सा शब्दों के सरल अर्थ" : "Simple Glossary"}
              </p>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {explanation.glossary.map((g, idx) => (
                  <div key={idx} className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <p className="text-xs font-semibold text-slate-900">{g.term}</p>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      {g.simpleMeaning}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {explanation.modelUsed && (
            <p className="text-[11px] text-slate-400">
              Generated using {explanation.modelUsed} on{" "}
              {new Date(explanation.generatedAt).toLocaleString("en-IN")}
            </p>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
          <p className={`text-sm text-slate-600 ${isHindi ? "font-hindi" : ""}`}>
            {isHindi
              ? "इस रिपोर्ट की सरल हिंदी व्याख्या अभी नहीं बनी है। ऊपर 'व्याख्या बनाएं' पर क्लिक करें।"
              : "No explanation generated for this language yet. Click Generate to explain the verified report values."}
          </p>
        </div>
      )}

      <p
        className={`text-[11px] text-slate-500 border-t border-slate-100 pt-3 ${
          isHindi ? "font-hindi" : ""
        }`}
      >
        {explanation?.disclaimer ||
          (isHindi ? EDUCATIONAL_DISCLAIMER_HI : EDUCATIONAL_DISCLAIMER)}
      </p>
    </div>
  );
}
