/**
 * Unit-safe report comparator & trend series builder.
 *
 * SAFETY RULES:
 * - Matches tests strictly by canonicalKey (never guesses fuzzy string matches).
 * - Never silently converts incompatible units (e.g., mg/dL vs mmol/L).
 * - Explains explicitly why any test could not be compared.
 */

function round3(val) {
  return Math.round(val * 1000) / 1000;
}

/**
 * Compares an earlier report (reportA / previous) with a newer report (reportB / current).
 */
export function compareTwoReports(reportA, reportB) {
  const rowsA = reportA.results || [];
  const rowsB = reportB.results || [];

  const matchedBIndices = new Set();
  const comparable = [];
  const unitMismatch = [];
  const uncomparable = [];
  const unmatchedA = [];
  const unmatchedB = [];

  for (const rowA of rowsA) {
    if (!rowA.canonicalKey) {
      unmatchedA.push({
        testName: rowA.displayTestName || rowA.rawTestName,
        valueRaw: rowA.valueRaw,
        unit: rowA.unitNormalized || rowA.unitRaw || "",
        report: "A",
        reason: "Test name could not be matched reliably to a known canonical lab marker.",
      });
      continue;
    }

    const matchIdx = rowsB.findIndex(
      (b, idx) => !matchedBIndices.has(idx) && b.canonicalKey === rowA.canonicalKey
    );

    if (matchIdx === -1) {
      unmatchedA.push({
        testName: rowA.displayTestName || rowA.rawTestName,
        valueRaw: rowA.valueRaw,
        unit: rowA.unitNormalized || rowA.unitRaw || "",
        report: "A",
        reason: "No matching test found in Report B.",
      });
      continue;
    }

    matchedBIndices.add(matchIdx);
    const rowB = rowsB[matchIdx];
    const testName = rowB.displayTestName || rowA.displayTestName || rowA.rawTestName;
    const unitA = (rowA.unitNormalized || rowA.unitRaw || "").trim();
    const unitB = (rowB.unitNormalized || rowB.unitRaw || "").trim();

    if (!unitA || !unitB) {
      unitMismatch.push({
        canonicalKey: rowA.canonicalKey,
        displayTestName: testName,
        previousValue: rowA.valueRaw,
        currentValue: rowB.valueRaw,
        previousUnit: unitA || "MISSING",
        currentUnit: unitB || "MISSING",
        reason: "One or both reports are missing a unit; comparison skipped to avoid errors.",
      });
      continue;
    }

    if (unitA !== unitB) {
      unitMismatch.push({
        canonicalKey: rowA.canonicalKey,
        displayTestName: testName,
        previousValue: rowA.valueRaw,
        currentValue: rowB.valueRaw,
        previousUnit: unitA,
        currentUnit: unitB,
        reason: `Units differ (${unitA} vs ${unitB}). ReportSaathi does not silently convert units.`,
      });
      continue;
    }

    if (
      rowA.valueNumeric === null ||
      rowA.valueNumeric === undefined ||
      rowB.valueNumeric === null ||
      rowB.valueNumeric === undefined
    ) {
      uncomparable.push({
        canonicalKey: rowA.canonicalKey,
        displayTestName: testName,
        previousValue: rowA.valueRaw,
        currentValue: rowB.valueRaw,
        unit: unitA,
        reason: "One or both reported values are non-numeric or missing.",
      });
      continue;
    }

    const delta = round3(rowB.valueNumeric - rowA.valueNumeric);
    const percentChange =
      rowA.valueNumeric !== 0 ? round3((delta / rowA.valueNumeric) * 100) : null;

    comparable.push({
      canonicalKey: rowA.canonicalKey,
      displayTestName: testName,
      unit: unitA,
      previousValue: rowA.valueNumeric,
      currentValue: rowB.valueNumeric,
      delta,
      percentChange,
      previousStatus: rowA.evaluationStatus,
      currentStatus: rowB.evaluationStatus,
      statusChanged: rowA.evaluationStatus !== rowB.evaluationStatus,
    });
  }

  rowsB.forEach((rowB, idx) => {
    if (matchedBIndices.has(idx)) return;
    unmatchedB.push({
      testName: rowB.displayTestName || rowB.rawTestName,
      valueRaw: rowB.valueRaw,
      unit: rowB.unitNormalized || rowB.unitRaw || "",
      report: "B",
      reason: rowB.canonicalKey
        ? "No matching test found in Report A."
        : "Test name could not be matched reliably to a known canonical lab marker.",
    });
  });

  return {
    reportA: {
      id: reportA._id,
      title: reportA.title,
      reportDate: reportA.reportDate,
      category: reportA.category,
    },
    reportB: {
      id: reportB._id,
      title: reportB.title,
      reportDate: reportB.reportDate,
      category: reportB.category,
    },
    comparable,
    unitMismatch,
    uncomparable,
    unmatchedA,
    unmatchedB,
  };
}

/**
 * Lists distinct (canonicalKey, unit) metrics present across the user's reports
 * so trend charts never mix incompatible units on one Y-axis.
 */
export function listAvailableMetrics(reports) {
  const map = new Map();

  for (const report of reports) {
    for (const row of report.results || []) {
      const unit = (row.unitNormalized || row.unitRaw || "").trim();
      if (!row.canonicalKey || !unit || row.valueNumeric === null || row.valueNumeric === undefined) {
        continue;
      }
      const key = `${row.canonicalKey}::${unit}`;
      if (!map.has(key)) {
        map.set(key, {
          canonicalKey: row.canonicalKey,
          displayTestName: row.displayTestName || row.rawTestName,
          unit,
          count: 0,
        });
      }
      map.get(key).count += 1;
    }
  }

  return Array.from(map.values()).sort((a, b) =>
    a.displayTestName.localeCompare(b.displayTestName)
  );
}

/**
 * Builds chronological time-series points for a single canonicalKey + exact unit.
 */
export function buildMetricSeries(reports, canonicalKey, unitFilter = "") {
  const sorted = [...reports].sort((a, b) => {
    const da = new Date(a.reportDate || a.uploadedAt || a.createdAt).getTime();
    const db = new Date(b.reportDate || b.uploadedAt || b.createdAt).getTime();
    return da - db;
  });

  const points = [];
  for (const report of sorted) {
    const row = (report.results || []).find((r) => {
      if (r.canonicalKey !== canonicalKey) return false;
      if (r.valueNumeric === null || r.valueNumeric === undefined) return false;
      const unit = (r.unitNormalized || r.unitRaw || "").trim();
      if (!unit) return false;
      return unitFilter ? unit === unitFilter : true;
    });
    if (!row) continue;

    const effectiveUnit = (row.unitNormalized || row.unitRaw || "").trim();
    const dateValue = report.reportDate || report.uploadedAt || report.createdAt;
    const dateObj = new Date(dateValue);
    const dateLabel = Number.isNaN(dateObj.getTime())
      ? "Unknown"
      : dateObj.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

    points.push({
      reportId: report._id,
      title: report.title,
      date: dateObj.toISOString(),
      dateLabel,
      valueNumeric: row.valueNumeric,
      unit: effectiveUnit,
      evaluationStatus: row.evaluationStatus,
      referenceLow: row.referenceLow,
      referenceHigh: row.referenceHigh,
    });
  }

  return points;
}
