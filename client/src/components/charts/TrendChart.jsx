import React from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceArea,
  ReferenceLine,
} from "recharts";
import { TrendingUp } from "lucide-react";
import EmptyState from "../common/EmptyState.jsx";
import { STAGE_NOTES } from "../../utils/constants.js";
import { useLanguage } from "../../context/LanguageContext.jsx";

function CustomTooltip({ active, payload, unit }) {
  if (!active || !payload?.length) return null;
  const pt = payload[0].payload;
  const hasRange =
    typeof pt.referenceLow === "number" && typeof pt.referenceHigh === "number";

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-md text-xs space-y-1">
      <p className="font-semibold text-slate-900">{pt.dateLabel}</p>
      <p className="text-teal-700 font-medium">
        Value: {pt.valueNumeric} {unit}
      </p>
      {hasRange && (
        <p className="text-slate-500">
          Printed range: {pt.referenceLow} – {pt.referenceHigh} {unit}
        </p>
      )}
      {pt.evaluationStatus && (
        <p className="text-[11px] font-semibold text-slate-700">
          Status: {pt.evaluationStatus}
        </p>
      )}
    </div>
  );
}

export default function TrendChart({ data = [], metricLabel = "Selected Metric", unit = "" }) {
  const { isHindi } = useLanguage();

  if (!data.length) {
    return (
      <EmptyState
        icon={TrendingUp}
        title={isHindi ? "कोई ऐतिहासिक डेटा उपलब्ध नहीं" : "No historical series loaded"}
        description={
          isHindi
            ? "कई तारीखों की रिपोर्ट होने पर समान यूनिट वाले मान यहां चार्ट में दिखेंगे।"
            : "Once reports across multiple dates are stored in MongoDB Atlas, Recharts will plot compatible unit values over time here."
        }
        stageNote={STAGE_NOTES.comparison}
      />
    );
  }

  // Extract printed reference band from the latest point with numeric bounds
  const bandPoint = [...data]
    .reverse()
    .find((p) => typeof p.referenceLow === "number" && typeof p.referenceHigh === "number");
  const refLow = bandPoint?.referenceLow ?? null;
  const refHigh = bandPoint?.referenceHigh ?? null;

  const upperOnlyPoint =
    !bandPoint &&
    [...data].reverse().find((p) => p.referenceLow == null && typeof p.referenceHigh === "number");
  const upperOnly = upperOnlyPoint?.referenceHigh ?? null;

  // Compute safe Y-axis domain so the reference band and points always have breathing room
  const values = data.map((p) => p.valueNumeric).filter((v) => typeof v === "number");
  if (refLow !== null) values.push(refLow);
  if (refHigh !== null) values.push(refHigh);
  if (upperOnly !== null) values.push(upperOnly);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const pad = Math.max((maxVal - minVal) * 0.2, 1);
  const yDomain = [Math.max(0, Math.floor(minVal - pad)), Math.ceil(maxVal + pad)];

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            {metricLabel} {unit ? `(${unit})` : ""}
          </h3>
          <p className={`text-xs text-slate-500 ${isHindi ? "font-hindi" : ""}`}>
            {isHindi
              ? "केवल समान यूनिट वाले मान एक साथ दिखाए जाते हैं।"
              : "Values plotted strictly within a single compatible unit."}
          </p>
        </div>
        {refLow !== null && refHigh !== null && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
            <span className="h-2 w-2 rounded-sm bg-emerald-400/70" />
            Printed range: {refLow}–{refHigh} {unit}
          </span>
        )}
        {refLow === null && upperOnly !== null && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
            Upper limit: &lt; {upperOnly} {unit}
          </span>
        )}
      </div>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="dateLabel" tick={{ fontSize: 12, fill: "#64748b" }} />
            <YAxis domain={yDomain} tick={{ fontSize: 12, fill: "#64748b" }} />
            <Tooltip content={<CustomTooltip unit={unit} />} />

            {refLow !== null && refHigh !== null && (
              <>
                <ReferenceArea
                  y1={refLow}
                  y2={refHigh}
                  fill="#10b981"
                  fillOpacity={0.1}
                  strokeOpacity={0}
                />
                <ReferenceLine y={refLow} stroke="#10b981" strokeDasharray="4 4" strokeWidth={1} />
                <ReferenceLine y={refHigh} stroke="#10b981" strokeDasharray="4 4" strokeWidth={1} />
              </>
            )}

            {refLow === null && upperOnly !== null && (
              <ReferenceLine y={upperOnly} stroke="#10b981" strokeDasharray="4 4" strokeWidth={1.5} />
            )}

            <Line
              type="monotone"
              dataKey="valueNumeric"
              name={metricLabel}
              stroke="#0d9488"
              strokeWidth={2.5}
              dot={{ r: 5, fill: "#0d9488", stroke: "#ffffff", strokeWidth: 2 }}
              activeDot={{ r: 7 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
