import test from "node:test";
import assert from "node:assert/strict";
import {
  EDUCATIONAL_DISCLAIMER_EN,
  EDUCATIONAL_DISCLAIMER_HI,
  buildPromptPayload,
  validateExplanationJson,
} from "../src/services/geminiService.js";

const SAMPLE_REPORT = {
  _id: "rep1",
  title: "Synthetic CBC",
  category: "cbc",
  sourceFile: { extractionMethod: "pymupdf" },
  results: [
    {
      _id: "row1",
      rawTestName: "Hemoglobin",
      displayTestName: "Hemoglobin",
      valueRaw: "11.4",
      unitNormalized: "g/dL",
      referenceRangeRaw: "13.0 - 17.0",
      evaluationStatus: "LOW",
      evaluationReason: "Below printed lower bound (13 g/dL).",
      needsManualCheck: false,
    },
    {
      _id: "row2",
      rawTestName: "Custom Test",
      displayTestName: "Custom Test",
      valueRaw: "5.2",
      unitNormalized: "mg/dL",
      referenceRangeRaw: "",
      evaluationStatus: "NEEDS_REVIEW",
      evaluationReason: "Reference range is missing.",
      needsManualCheck: true,
    },
  ],
};

test("buildPromptPayload excludes user identifiers and marks missing ranges clearly", () => {
  const payload = buildPromptPayload(SAMPLE_REPORT, "en");
  assert.equal("userId" in payload, false);
  assert.equal(payload.items[0].statusFromBackend, "LOW");
  assert.equal(payload.items[1].printedReferenceRange, "MISSING");
  assert.equal(payload.items[1].statusFromBackend, "NEEDS_REVIEW");
});

test("validateExplanationJson forces backend statuses and injects disclaimers & review notice", () => {
  const llmOutput = {
    summary: "This educational summary explains the reported values clearly.",
    glossary: [{ term: "Hemoglobin", simpleMeaning: "A protein in red blood cells." }],
    itemExplanations: [
      {
        index: 0,
        testName: "Hemoglobin",
        statusFromBackend: "HIGH", // Attempted hallucination — MUST be ignored!
        explanation: "This number is below the printed reference range shown on the report.",
      },
      {
        index: 1,
        testName: "Custom Test",
        explanation: "The printed range is missing, so please check the original report.",
      },
    ],
    doctorQuestions: [
      "What could explain the hemoglobin value relative to this report's range?",
    ],
  };

  const en = validateExplanationJson(llmOutput, SAMPLE_REPORT, "en", "gemini-2.5-flash");
  assert.equal(en.disclaimer, EDUCATIONAL_DISCLAIMER_EN);
  assert.equal(en.itemExplanations[0].statusFromBackend, "LOW");
  assert.match(en.reviewNotice, /NEEDS_REVIEW/);

  const hi = validateExplanationJson(llmOutput, SAMPLE_REPORT, "hi", "gemini-2.5-flash");
  assert.equal(hi.disclaimer, EDUCATIONAL_DISCLAIMER_HI);
  assert.match(hi.reviewNotice, /NEEDS_REVIEW/);
});

test("validateExplanationJson rejects incomplete or malformed AI output", () => {
  assert.throws(
    () => validateExplanationJson({ summary: "Too short" }, SAMPLE_REPORT, "en"),
    /summary/i
  );
  assert.throws(
    () =>
      validateExplanationJson(
        {
          summary: "A valid length educational summary without items.",
          glossary: [],
          itemExplanations: [],
          doctorQuestions: ["Valid question to discuss?"],
        },
        SAMPLE_REPORT,
        "en"
      ),
    /per-test explanations/i
  );
  assert.throws(
    () =>
      validateExplanationJson(
        {
          summary: "A valid length educational summary without questions.",
          glossary: [],
          itemExplanations: [{ index: 0, testName: "Hb", explanation: "Some note." }],
          doctorQuestions: [],
        },
        SAMPLE_REPORT,
        "en"
      ),
    /questions/i
  );
});
