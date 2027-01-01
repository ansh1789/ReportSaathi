import React from "react";

const TONE_MAP = {
  teal: {
    bar: "from-teal-500 to-emerald-500",
    icon: "bg-teal-50 text-teal-700 ring-teal-100",
    badge: "bg-teal-50 text-teal-700",
  },
  blue: {
    bar: "from-blue-500 to-sky-500",
    icon: "bg-blue-50 text-blue-700 ring-blue-100",
    badge: "bg-blue-50 text-blue-700",
  },
  emerald: {
    bar: "from-emerald-500 to-green-500",
    icon: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    badge: "bg-emerald-50 text-emerald-700",
  },
  rose: {
    bar: "from-rose-500 to-red-500",
    icon: "bg-rose-50 text-rose-700 ring-rose-100",
    badge: "bg-rose-50 text-rose-700",
  },
  amber: {
    bar: "from-amber-500 to-orange-500",
    icon: "bg-amber-50 text-amber-700 ring-amber-100",
    badge: "bg-amber-50 text-amber-800",
  },
};

export default function SummaryStatCard({
  label,
  value = "—",
  hint,
  badge,
  icon: Icon,
  tone = "teal",
}) {
  const styles = TONE_MAP[tone] || TONE_MAP.teal;

  return (
    <div className="card relative overflow-hidden p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${styles.bar}`} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 truncate">
            {label}
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <p className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {value}
            </p>
            {badge && (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${styles.badge}`}
              >
                {badge}
              </span>
            )}
          </div>
          {hint && <p className="mt-1.5 text-xs text-slate-500 truncate">{hint}</p>}
        </div>
        {Icon && (
          <div
            className={`h-10 w-10 rounded-xl ring-1 flex items-center justify-center shrink-0 ${styles.icon}`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
