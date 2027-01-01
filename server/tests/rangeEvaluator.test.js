import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateResultRow,
  parseReferenceRange,
} from "../src/services/rangeEvaluator.js";

test("interval range: LOW, NORMAL, HIGH, and inclusive boundary values", () => {
  assert.equal(
    evaluateResultRow({
      rawTestName: "Hemoglobin",
      valueRaw: "11.4",
      unitRaw: "g/dL",
      referenceRangeRaw: "13.0 - 17.0",
    }).evaluationStatus,
    "LOW"
  );

  // Inclusive boundaries -> NORMAL
  assert.equal(
    evaluateResultRow({
      rawTestName: "Hemoglobin",
      valueRaw: "13.0",
      unitRaw: "g/dL",
      referenceRangeRaw: "13.0 - 17.0",
    }).evaluationStatus,
    "NORMAL"
  );
  assert.equal(
    evaluateResultRow({
      rawTestName: "Hemoglobin",
      valueRaw: "17.0",
      unitRaw: "g/dL",
      referenceRangeRaw: "13.0 - 17.0",
    }).evaluationStatus,
    "NORMAL"
  );

  assert.equal(
    evaluateResultRow({
      rawTestName: "WBC Count",
      valueRaw: "11.8",
      unitRaw: "x10^3/uL",
      referenceRangeRaw: "4.0–11.0", // en-dash
    }).evaluationStatus,
    "HIGH"
  );
});

test("inequality boundary checks (<, <=, >, >=)", () => {
  assert.equal(
    evaluateResultRow({
      rawTestName: "HbA1c",
      valueRaw: "5.5",
      unitRaw: "%",
      referenceRangeRaw: "< 5.7",
    }).evaluationStatus,
    "NORMAL"
  );
  // Strict < 5.7: boundary 5.7 is HIGH
  assert.equal(
    evaluateResultRow({
      rawTestName: "HbA1c",
      valueRaw: "5.7",
      unitRaw: "%",
      referenceRangeRaw: "< 5.7",
    }).evaluationStatus,
    "HIGH"
  );
  // Inclusive <= 5.7: boundary 5.7 is NORMAL
  assert.equal(
    evaluateResultRow({
      rawTestName: "HbA1c",
      valueRaw: "5.7",
      unitRaw: "%",
      referenceRangeRaw: "<= 5.7",
    }).evaluationStatus,
    "NORMAL"
  );
  // Strict > 40: boundary 40 is LOW
  assert.equal(
    evaluateResultRow({
      rawTestName: "HDL",
      valueRaw: "40",
      unitRaw: "mg/dL",
      referenceRangeRaw: "> 40",
    }).evaluationStatus,
    "LOW"
  );
  // Inclusive >= 40: boundary 40 is NORMAL
  assert.equal(
    evaluateResultRow({
      rawTestName: "HDL",
      valueRaw: "40",
      unitRaw: "mg/dL",
      referenceRangeRaw: ">= 40",
    }).evaluationStatus,
    "NORMAL"
  );
});

test("missing, invalid, ambiguous, and reversed inputs return NEEDS_REVIEW", () => {
  // Missing reference range (never invent generic range!)
  assert.equal(
    evaluateResultRow({
      rawTestName: "Hemoglobin",
      valueRaw: "14.2",
      unitRaw: "g/dL",
      referenceRangeRaw: "",
    }).evaluationStatus,
    "NEEDS_REVIEW"
  );

  // Missing unit
  assert.equal(
    evaluateResultRow({
      rawTestName: "Hemoglobin",
      valueRaw: "14.2",
      unitRaw: "",
      referenceRangeRaw: "13.0 - 17.0",
    }).evaluationStatus,
    "NEEDS_REVIEW"
  );

  // Invalid numeric value
  assert.equal(
    evaluateResultRow({
      rawTestName: "Hemoglobin",
      valueRaw: "Pending",
      unitRaw: "g/dL",
      referenceRangeRaw: "13.0 - 17.0",
    }).evaluationStatus,
    "NEEDS_REVIEW"
  );

  // Multi-gender unsplit range
  assert.equal(parseReferenceRange("M: 13-17, F: 12-15").rangeOperator, "unknown");
  assert.equal(
    evaluateResultRow({
      rawTestName: "Hemoglobin",
      valueRaw: "14.0",
      unitRaw: "g/dL",
      referenceRangeRaw: "M: 13-17, F: 12-15",
    }).evaluationStatus,
    "NEEDS_REVIEW"
  );

  // Reversed range
  assert.equal(parseReferenceRange("17.0 - 13.0").rangeOperator, "unknown");

  // Qualitative range
  assert.equal(parseReferenceRange("Negative").rangeOperator, "unknown");
});

test("low extraction confidence keeps status but flags needsManualCheck", () => {
  const row = evaluateResultRow({
    rawTestName: "Hemoglobin",
    valueRaw: "14.2",
    unitRaw: "gm/dl",
    referenceRangeRaw: "13.0 - 17.0",
    confidence: 0.55,
  });
  assert.equal(row.evaluationStatus, "NORMAL");
  assert.equal(row.unitNormalized, "g/dL");
  assert.equal(row.needsManualCheck, true);
});
