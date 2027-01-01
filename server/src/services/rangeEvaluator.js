import {
  normalizeTestName,
  normalizeUnit,
  parseNumericValue,
} from "./normalizer.js";

/**
 * Parses a PRINTED reference range string deterministically.
 * Supported unambiguous formats:
 *   - Interval:    "13.0 - 17.0", "70–99", "4.0 to 11.0"
 *   - Upper bound: "< 5.7", "<= 140", "≤ 200"
 *   - Lower bound: "> 40", ">= 60", "≥ 60"
 *
 * Anything missing, qualitative, multi-gender unsplit ("M: 13-17, F: 12-15"),
 * reversed ("17 - 13"), or ambiguous returns rangeOperator: "unknown".
 */
export function parseReferenceRange(rangeRaw) {
  const raw = String(rangeRaw ?? "").replace(/\s+/g, " ").trim();
  if (!raw) {
    return {
      rangeOperator: "unknown",
      referenceLow: null,
      referenceHigh: null,
      error: "Reference range is missing from the report.",
    };
  }

  // Normalize unicode comparison symbols and dashes
  const normalized = raw
    .replace(/,/g, "")
    .replace(/[–—]/g, "-")
    .replace(/≤/g, "<=")
    .replace(/≥/g, ">=")
    .trim();

  // Reject multi-segment/gender-specific unsplit ranges explicitly
  if (/[;:]|\b(male|female|adult|child|or|m\/f)\b/i.test(normalized)) {
    return {
      rangeOperator: "unknown",
      referenceLow: null,
      referenceHigh: null,
      error: "Reference range contains multiple/conditional bounds and needs manual review.",
    };
  }

  // Interval: min - max  OR  min to max
  const betweenMatch = normalized.match(
    /^(-?\d+(?:\.\d+)?)\s*(?:-|to)\s*(-?\d+(?:\.\d+)?)$/i
  );
  if (betweenMatch) {
    const low = Number(betweenMatch[1]);
    const high = Number(betweenMatch[2]);
    if (!Number.isFinite(low) || !Number.isFinite(high)) {
      return {
        rangeOperator: "unknown",
        referenceLow: null,
        referenceHigh: null,
        error: "Reference range contains invalid numbers.",
      };
    }
    if (low > high) {
      return {
        rangeOperator: "unknown",
        referenceLow: null,
        referenceHigh: null,
        error: "Reference range lower bound is greater than upper bound.",
      };
    }
    return {
      rangeOperator: "between",
      referenceLow: low,
      referenceHigh: high,
      error: null,
    };
  }

  // Upper bound: < X or <= X
  const upperMatch = normalized.match(/^(<=|<)\s*(-?\d+(?:\.\d+)?)$/);
  if (upperMatch) {
    const op = upperMatch[1] === "<=" ? "lte" : "lt";
    const high = Number(upperMatch[2]);
    if (!Number.isFinite(high)) {
      return {
        rangeOperator: "unknown",
        referenceLow: null,
        referenceHigh: null,
        error: "Upper-bound reference range is invalid.",
      };
    }
    return {
      rangeOperator: op,
      referenceLow: null,
      referenceHigh: high,
      error: null,
    };
  }

  // Lower bound: > X or >= X
  const lowerMatch = normalized.match(/^(>=|>)\s*(-?\d+(?:\.\d+)?)$/);
  if (lowerMatch) {
    const op = lowerMatch[1] === ">=" ? "gte" : "gt";
    const low = Number(lowerMatch[2]);
    if (!Number.isFinite(low)) {
      return {
        rangeOperator: "unknown",
        referenceLow: null,
        referenceHigh: null,
        error: "Lower-bound reference range is invalid.",
      };
    }
    return {
      rangeOperator: op,
      referenceLow: low,
      referenceHigh: null,
      error: null,
    };
  }

  return {
    rangeOperator: "unknown",
    referenceLow: null,
    referenceHigh: null,
    error: "Reference range format is ambiguous or qualitative and needs manual review.",
  };
}

/**
 * Deterministic backend classification against the printed reference range.
 * Never invents ranges. Never uses Gemini. Never converts units.
 *
 * Returns { evaluationStatus, evaluationReason, needsManualCheck }.
 */
export function classifyResult({ valueNumeric, unitNormalized, parsedRange, confidence = null }) {
  if (valueNumeric === null || valueNumeric === undefined || !Number.isFinite(valueNumeric)) {
    return {
      evaluationStatus: "NEEDS_REVIEW",
      evaluationReason: "Reported value is missing or non-numeric; please review manually.",
      needsManualCheck: true,
    };
  }

  if (!unitNormalized) {
    return {
      evaluationStatus: "NEEDS_REVIEW",
      evaluationReason: "Unit is missing; verify the printed unit before interpreting this value.",
      needsManualCheck: true,
    };
  }

  if (!parsedRange || parsedRange.rangeOperator === "unknown") {
    return {
      evaluationStatus: "NEEDS_REVIEW",
      evaluationReason:
        parsedRange?.error || "Printed reference range could not be parsed reliably.",
      needsManualCheck: true,
    };
  }

  const lowConf = typeof confidence === "number" && confidence < 0.7;
  const confNote = lowConf ? " (Low extraction confidence — please double-check.)" : "";
  const { rangeOperator, referenceLow, referenceHigh } = parsedRange;

  if (rangeOperator === "between") {
    if (valueNumeric < referenceLow) {
      return {
        evaluationStatus: "LOW",
        evaluationReason: `Below printed lower bound (${referenceLow} ${unitNormalized}).${confNote}`,
        needsManualCheck: lowConf,
      };
    }
    if (valueNumeric > referenceHigh) {
      return {
        evaluationStatus: "HIGH",
        evaluationReason: `Above printed upper bound (${referenceHigh} ${unitNormalized}).${confNote}`,
        needsManualCheck: lowConf,
      };
    }
    return {
      evaluationStatus: "NORMAL",
      evaluationReason: `Within printed range (${referenceLow} - ${referenceHigh} ${unitNormalized}).${confNote}`,
      needsManualCheck: lowConf,
    };
  }

  if (rangeOperator === "lt") {
    if (valueNumeric < referenceHigh) {
      return {
        evaluationStatus: "NORMAL",
        evaluationReason: `Below printed threshold (< ${referenceHigh} ${unitNormalized}).${confNote}`,
        needsManualCheck: lowConf,
      };
    }
    return {
      evaluationStatus: "HIGH",
      evaluationReason: `At or above printed threshold (< ${referenceHigh} ${unitNormalized}).${confNote}`,
      needsManualCheck: lowConf,
    };
  }

  if (rangeOperator === "lte") {
    if (valueNumeric <= referenceHigh) {
      return {
        evaluationStatus: "NORMAL",
        evaluationReason: `Within printed upper limit (<= ${referenceHigh} ${unitNormalized}).${confNote}`,
        needsManualCheck: lowConf,
      };
    }
    return {
      evaluationStatus: "HIGH",
      evaluationReason: `Above printed upper limit (<= ${referenceHigh} ${unitNormalized}).${confNote}`,
      needsManualCheck: lowConf,
    };
  }

  if (rangeOperator === "gt") {
    if (valueNumeric > referenceLow) {
      return {
        evaluationStatus: "NORMAL",
        evaluationReason: `Above printed lower threshold (> ${referenceLow} ${unitNormalized}).${confNote}`,
        needsManualCheck: lowConf,
      };
    }
    return {
      evaluationStatus: "LOW",
      evaluationReason: `At or below printed lower threshold (> ${referenceLow} ${unitNormalized}).${confNote}`,
      needsManualCheck: lowConf,
    };
  }

  if (rangeOperator === "gte") {
    if (valueNumeric >= referenceLow) {
      return {
        evaluationStatus: "NORMAL",
        evaluationReason: `At or above printed lower limit (>= ${referenceLow} ${unitNormalized}).${confNote}`,
        needsManualCheck: lowConf,
      };
    }
    return {
      evaluationStatus: "LOW",
      evaluationReason: `Below printed lower limit (>= ${referenceLow} ${unitNormalized}).${confNote}`,
      needsManualCheck: lowConf,
    };
  }

  return {
    evaluationStatus: "NEEDS_REVIEW",
    evaluationReason: "Unsupported reference range operator.",
    needsManualCheck: true,
  };
}

/**
 * Full deterministic pipeline for a single extracted or manually edited row.
 */
export function evaluateResultRow(row) {
  const rawTestName = String(row.rawTestName || "").trim();
  const valueRaw = String(row.valueRaw ?? "").trim();
  const unitRaw = String(row.unitRaw ?? "").trim();
  const referenceRangeRaw = String(row.referenceRangeRaw ?? "").trim();
  const confidence = typeof row.confidence === "number" ? row.confidence : null;

  const { canonicalKey, displayTestName } = normalizeTestName(rawTestName);
  const unitNormalized = normalizeUnit(unitRaw);
  const valueNumeric = parseNumericValue(valueRaw);
  const parsedRange = parseReferenceRange(referenceRangeRaw);

  const { evaluationStatus, evaluationReason, needsManualCheck } = classifyResult({
    valueNumeric,
    unitNormalized,
    parsedRange,
    confidence,
  });

  return {
    canonicalKey,
    rawTestName,
    displayTestName,
    valueRaw,
    valueNumeric,
    unitRaw,
    unitNormalized,
    referenceRangeRaw,
    referenceLow: parsedRange.referenceLow,
    referenceHigh: parsedRange.referenceHigh,
    rangeOperator: parsedRange.rangeOperator,
    evaluationStatus,
    evaluationReason,
    confidence,
    needsManualCheck,
  };
}
