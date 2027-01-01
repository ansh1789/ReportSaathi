import React from "react";

const TONE_MAP = {
  teal: "bg-teal-50 text-teal-700",
  blue: "bg-blue-50 text-blue-700",
  emerald: "bg-emerald-50 text-emerald-700",
  rose: "bg-rose-50 text-rose-700",
  amber: "bg-amber-50 text-amber-700",
};

export default function SummaryStatCard({ label, value = "—", hint, icon: Icon, tone = "teal" }) {
  const iconTone = TONE_MAP[tone] || TONE_MAP.teal;

  return (
    <div className="card p-5 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
        <p className="mt-1.5 text-2xl font-bold text-slate-900">{value}</p>
        {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      </div>
      {Icon && (
        <div className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${iconTone}`}>
          <Icon className="h-5 w-5" />
        </div>
      )}
    </div>
  );
}
