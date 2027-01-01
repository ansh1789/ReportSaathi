import React from "react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";
import { PieChart as PieIcon } from "lucide-react";

const SEGMENTS = [
  { key: "normal", labelEn: "NORMAL", labelHi: "सामान्य", color: "#10b981", pill: "bg-emerald-50 text-emerald-700" },
  { key: "low", labelEn: "LOW", labelHi: "कम", color: "#3b82f6", pill: "bg-blue-50 text-blue-700" },
  { key: "high", labelEn: "HIGH", labelHi: "अधिक", color: "#f43f5e", pill: "bg-rose-50 text-rose-700" },
  { key: "needsReview", labelEn: "NEEDS REVIEW", labelHi: "समीक्षा आवश्यक", color: "#f59e0b", pill: "bg-amber-50 text-amber-800" },
];

export default function ResultDistributionChart({ totals, isHindi = false }) {
  const counts = {
    normal: totals?.totalNormal || 0,
    low: totals?.totalLow || 0,
    high: totals?.totalHigh || 0,
    needsReview: totals?.totalNeedsReview || 0,
  };
  const totalMarkers = counts.normal + counts.low + counts.high + counts.needsReview;

  const chartData = SEGMENTS.map((seg) => ({
    ...seg,
    name: isHindi ? seg.labelHi : seg.labelEn,
    value: counts[seg.key],
  })).filter((d) => d.value > 0);

  return (
    <div className="card p-5 sm:p-6 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
            <PieIcon className="h-4 w-4" />
          </div>
          <div>
            <h3 className={`text-sm font-semibold text-slate-900 ${isHindi ? "font-hindi" : ""}`}>
              {isHindi ? "परिणाम वितरण" : "Result Distribution"}
            </h3>
            <p className="text-[11px] text-slate-500">
              {isHindi
                ? "सभी रिपोर्ट में जांचे गए टेस्ट मान"
                : "Deterministic classifications across all reports"}
            </p>
          </div>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 tabular-nums">
          {totalMarkers} {isHindi ? "मान" : "tests"}
        </span>
      </div>

      {totalMarkers === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 py-8 text-center">
          <p className="text-xs text-slate-500">
            {isHindi
              ? "वितरण चार्ट देखने के लिए कोई रिपोर्ट विश्लेषण करें।"
              : "Analyze a report to visualize your status breakdown."}
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-12 gap-5 items-center">
          <div className="sm:col-span-5 relative h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={72}
                  paddingAngle={chartData.length > 1 ? 3 : 0}
                  strokeWidth={0}
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: "0.5rem",
                    borderColor: "#e2e8f0",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-slate-900 tabular-nums leading-none">
                {totalMarkers}
              </span>
              <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500 mt-1">
                {isHindi ? "कुल मान" : "Total"}
              </span>
            </div>
          </div>

          <div className="sm:col-span-7 space-y-2.5">
            {SEGMENTS.map((seg) => {
              const count = counts[seg.key];
              const pct = totalMarkers > 0 ? Math.round((count / totalMarkers) * 100) : 0;
              return (
                <div key={seg.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-medium text-slate-700">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className={isHindi ? "font-hindi" : ""}>
                        {isHindi ? seg.labelHi : seg.labelEn}
                      </span>
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {count}{" "}
                      <span className="text-slate-400 font-normal">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: seg.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
