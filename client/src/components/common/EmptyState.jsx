import React from "react";
import { FileQuestion } from "lucide-react";

export default function EmptyState({
  icon: Icon = FileQuestion,
  title = "No records found",
  description,
  action,
  stageNote,
}) {
  return (
    <div className="card p-8 sm:p-10 text-center">
      <div className="h-12 w-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      {description && (
        <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">{description}</p>
      )}
      {stageNote && (
        <p className="mt-3 inline-block rounded-md bg-slate-100 border border-slate-200 px-3 py-1.5 text-xs text-slate-600">
          {stageNote}
        </p>
      )}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
