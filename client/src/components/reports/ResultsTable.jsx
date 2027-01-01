import React from "react";
import { ClipboardList, Plus, Trash2, Pencil } from "lucide-react";
import StatusBadge from "../common/StatusBadge.jsx";
import EmptyState from "../common/EmptyState.jsx";

export default function ResultsTable({
  results = [],
  editable = false,
  onFieldChange,
  onAddRow,
  onRemoveRow,
}) {
  if (!results.length && !editable) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="No extracted test rows"
        description="Switch to Edit Mode to add test rows manually, or upload a clearer laboratory report."
      />
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Test Name</th>
              <th className="px-4 py-3">Value</th>
              <th className="px-4 py-3">Unit</th>
              <th className="px-4 py-3">Printed Reference Range</th>
              <th className="px-4 py-3">Status</th>
              {editable && <th className="px-4 py-3 text-right">Action</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {results.map((row, idx) => (
              <tr key={row._id || `new-${idx}`} className="hover:bg-slate-50/70 align-top">
                <td className="px-4 py-3 font-medium text-slate-900">
                  {editable ? (
                    <input
                      className="input-field py-1.5"
                      value={row.rawTestName || ""}
                      placeholder="Test name"
                      onChange={(e) => onFieldChange?.(idx, "rawTestName", e.target.value)}
                    />
                  ) : (
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span>{row.displayTestName || row.rawTestName}</span>
                        {row.manuallyCorrected && (
                          <span
                            title={
                              row.originalExtracted
                                ? `Edited (original: ${row.originalExtracted.rawTestName} = ${row.originalExtracted.valueRaw} ${row.originalExtracted.unitRaw} [${row.originalExtracted.referenceRangeRaw || "no range"}])`
                                : "Manually edited"
                            }
                            className="inline-flex items-center gap-0.5 rounded bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700"
                          >
                            <Pencil className="h-2.5 w-2.5" /> Edited
                          </span>
                        )}
                      </div>
                      {row.evaluationReason && (
                        <p className="text-[11px] font-normal text-slate-500 mt-0.5">
                          {row.evaluationReason}
                        </p>
                      )}
                    </div>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-800">
                  {editable ? (
                    <input
                      className="input-field py-1.5 w-24"
                      value={row.valueRaw ?? ""}
                      placeholder="Value"
                      onChange={(e) => onFieldChange?.(idx, "valueRaw", e.target.value)}
                    />
                  ) : (
                    <span className="font-semibold">{row.valueRaw || "—"}</span>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {editable ? (
                    <input
                      className="input-field py-1.5 w-28"
                      value={row.unitRaw ?? ""}
                      placeholder="Unit"
                      onChange={(e) => onFieldChange?.(idx, "unitRaw", e.target.value)}
                    />
                  ) : (
                    row.unitNormalized || row.unitRaw || (
                      <span className="text-amber-700 text-xs font-medium">Missing</span>
                    )
                  )}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {editable ? (
                    <input
                      className="input-field py-1.5 w-36"
                      value={row.referenceRangeRaw ?? ""}
                      placeholder="e.g. 13.0 - 17.0"
                      onChange={(e) =>
                        onFieldChange?.(idx, "referenceRangeRaw", e.target.value)
                      }
                    />
                  ) : (
                    row.referenceRangeRaw || (
                      <span className="text-amber-700 text-xs font-medium">Missing</span>
                    )
                  )}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={row.evaluationStatus} />
                </td>
                {editable && (
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onRemoveRow?.(idx)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      title="Remove row"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editable && (
        <div className="bg-slate-50 border-t border-slate-200 px-4 py-3">
          <button type="button" onClick={onAddRow} className="btn-secondary py-1.5 px-3 text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Row
          </button>
        </div>
      )}
    </div>
  );
}
