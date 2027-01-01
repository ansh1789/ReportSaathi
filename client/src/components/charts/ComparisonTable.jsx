import React from "react";
import { GitCompareArrows } from "lucide-react";
import StatusBadge from "../common/StatusBadge.jsx";
import EmptyState from "../common/EmptyState.jsx";
import { formatDelta } from "../../utils/formatters.js";

export default function ComparisonTable({ rows = [], stageNote }) {
  if (!rows.length) {
    return (
      <EmptyState
        icon={GitCompareArrows}
        title="No comparison selected"
        description="Select two reports with matching tests and compatible units to inspect side-by-side differences. Incompatible units are never converted silently."
        stageNote={stageNote}
      />
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Test</th>
              <th className="px-4 py-3">Previous</th>
              <th className="px-4 py-3">Current</th>
              <th className="px-4 py-3">Difference</th>
              <th className="px-4 py-3">Previous Status</th>
              <th className="px-4 py-3">Current Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {rows.map((row, idx) => (
              <tr key={row.canonicalKey || idx} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-medium text-slate-900">{row.displayTestName}</td>
                <td className="px-4 py-3 text-slate-700">
                  {row.previousValue} {row.unit}
                </td>
                <td className="px-4 py-3 text-slate-900 font-medium">
                  {row.currentValue} {row.unit}
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {formatDelta(row.delta, row.unit)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={row.previousStatus} />
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={row.currentStatus} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
