import React from "react";
import { FlaskConical } from "lucide-react";

export default function DemoDataBadge({ label = "DEMO DATA" }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-700">
      <FlaskConical className="h-3 w-3" />
      {label}
    </span>
  );
}
