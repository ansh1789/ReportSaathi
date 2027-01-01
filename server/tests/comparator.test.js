import test from "node:test";
import assert from "node:assert/strict";
import {
  buildMetricSeries,
  compareTwoReports,
  listAvailableMetrics,
} from "../src/services/comparator.js";

test("compares matching canonical tests with identical units and computes deltas", () => {
  const reportA = {
    _id: "a",
    title: "CBC Oct",
    reportDate: "2025-10-15",
    category: "cbc",
    results: [
      {
        canonicalKey: "hemoglobin",
        displayTestName: "Hemoglobin",
        rawTestName: "Hb",
        valueRaw: "11.4",
        valueNumeric: 11.4,
        unitNormalized: "g/dL",
        evaluationStatus: "LOW",
      },
      {
        canonicalKey: null,
        rawTestName: "Unknown A",
        valueRaw: "5",
        unitNormalized: "U/L",
        evaluationStatus: "NEEDS_REVIEW",
      },
    ],
  };

  const reportB = {
    _id: "b",
    title: "CBC Jan",
    reportDate: "2026-01-20",
    category: "cbc",
    results: [
      {
        canonicalKey: "hemoglobin",
        displayTestName: "Hemoglobin",
        rawTestName: "Hemoglobin",
        valueRaw: "13.4",
        valueNumeric: 13.4,
        unitNormalized: "g/dL",
        evaluationStatus: "NORMAL",
      },
      {
        canonicalKey: "wbc",
        displayTestName: "WBC Count",
        rawTestName: "WBC Count",
        valueRaw: "7.6",
        valueNumeric: 7.6,
        unitNormalized: "x10^3/uL",
        evaluationStatus: "NORMAL",
      },
    ],
  };

  const result = compareTwoReports(reportA, reportB);
  assert.equal(result.comparable.length, 1);
  assert.equal(result.comparable[0].delta, 2);
  assert.equal(result.comparable[0].previousStatus, "LOW");
  assert.equal(result.comparable[0].currentStatus, "NORMAL");
  assert.equal(result.comparable[0].statusChanged, true);
  assert.equal(result.unmatchedA.length, 1);
  assert.equal(result.unmatchedB.length, 1);
});

test("never silently converts incompatible units (mg/dL vs mmol/L)", () => {
  const reportA = {
    _id: "a",
    title: "Glucose A",
    results: [
      {
        canonicalKey: "glucose_fasting",
        displayTestName: "Fasting Blood Glucose",
        valueRaw: "110",
        valueNumeric: 110,
        unitNormalized: "mg/dL",
        evaluationStatus: "HIGH",
      },
    ],
  };
  const reportB = {
    _id: "b",
    title: "Glucose B",
    results: [
      {
        canonicalKey: "glucose_fasting",
        displayTestName: "Fasting Blood Glucose",
        valueRaw: "5.2",
        valueNumeric: 5.2,
        unitNormalized: "mmol/L",
        evaluationStatus: "NORMAL",
      },
    ],
  };

  const result = compareTwoReports(reportA, reportB);
  assert.equal(result.comparable.length, 0);
  assert.equal(result.unitMismatch.length, 1);
  assert.match(result.unitMismatch[0].reason, /does not silently convert/i);
});

test("listAvailableMetrics and buildMetricSeries isolate units cleanly", () => {
  const reports = [
    {
      _id: "1",
      title: "R1",
      reportDate: "2025-10-15",
      results: [
        {
          canonicalKey: "glucose_fasting",
          displayTestName: "Fasting Blood Glucose",
          valueNumeric: 118,
          unitNormalized: "mg/dL",
          evaluationStatus: "HIGH",
        },
      ],
    },
    {
      _id: "2",
      title: "R2",
      reportDate: "2026-01-10",
      results: [
        {
          canonicalKey: "glucose_fasting",
          displayTestName: "Fasting Blood Glucose",
          valueNumeric: 5.2,
          unitNormalized: "mmol/L",
          evaluationStatus: "NORMAL",
        },
      ],
    },
  ];

  const metrics = listAvailableMetrics(reports);
  assert.equal(metrics.length, 2);

  const mgSeries = buildMetricSeries(reports, "glucose_fasting", "mg/dL");
  assert.equal(mgSeries.length, 1);
  assert.equal(mgSeries[0].valueNumeric, 118);
});
