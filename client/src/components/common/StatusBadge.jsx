import React from "react";
import { STATUS_META } from "../../utils/constants.js";
import { useLanguage } from "../../context/LanguageContext.jsx";

export default function StatusBadge({ status }) {
  const { isHindi } = useLanguage();
  const meta = STATUS_META[status] || STATUS_META.NEEDS_REVIEW;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide whitespace-nowrap ${meta.badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      <span className={isHindi ? "font-hindi" : ""}>
        {isHindi ? meta.labelHi : meta.label}
      </span>
    </span>
  );
}
