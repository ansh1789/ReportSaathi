import { GoogleGenAI, Type } from "@google/genai";
import { env, isGeminiConfigured } from "../config/env.js";

export const EDUCATIONAL_DISCLAIMER_EN =
  "ReportSaathi is an educational demonstration project. It does not provide medical diagnosis or treatment advice. Consult a qualified healthcare professional for interpretation of medical reports.";

export const EDUCATIONAL_DISCLAIMER_HI =
  "ReportSaathi एक शैक्षणिक डेमो प्रोजेक्ट है। यह चिकित्सा निदान या उपचार की सलाह नहीं देता। किसी भी मेडिकल रिपोर्ट की व्याख्या के लिए योग्य डॉक्टर या स्वास्थ्य विशेषज्ञ से परामर्श लें।";

const SYSTEM_INSTRUCTION = `
You are ReportSaathi, an educational assistant that explains already-extracted laboratory report data in simple, calm, non-alarming language.

STRICT SAFETY RULES — NEVER VIOLATE:
1. This is an educational demonstration ONLY. Never claim clinical accuracy or certainty.
2. NEVER diagnose diseases or medical conditions.
3. NEVER prescribe, suggest, or name specific medicines, dosages, supplements, or treatments.
4. NEVER recommend medical procedures.
5. NEVER invent test results, units, or reference ranges that were not given in the input JSON.
6. NEVER independently re-classify a test result. Treat each item's "statusFromBackend" (LOW, NORMAL, HIGH, NEEDS_REVIEW) as read-only fact computed by deterministic backend code.
7. Only explain the exact items provided by the backend.
8. If any item has statusFromBackend = "NEEDS_REVIEW", clearly communicate that the value, unit, or printed reference range was missing, ambiguous, or uncertain and should be double-checked against the original report before drawing conclusions.
9. Provide practical, neutral, non-diagnostic questions the user can discuss with a qualified healthcare professional.
10. Output strictly valid JSON matching the requested schema.
`.trim();

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    glossary: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          term: { type: Type.STRING },
          simpleMeaning: { type: Type.STRING },
        },
        required: ["term", "simpleMeaning"],
      },
    },
    itemExplanations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          index: { type: Type.INTEGER },
          testName: { type: Type.STRING },
          explanation: { type: Type.STRING },
        },
        required: ["index", "testName", "explanation"],
      },
    },
    doctorQuestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ["summary", "glossary", "itemExplanations", "doctorQuestions"],
};

function createServiceError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

/**
 * Builds the read-only structured fact payload passed to Gemini.
 * Notice no user email, password, or personal identifiers are ever sent.
 */
export function buildPromptPayload(report, language) {
  const targetLang =
    language === "hi"
      ? "Simple Hindi in Devanagari script (use everyday words; keep standard medical abbreviations like WBC/HbA1c in brackets where helpful)."
      : "Simple, clear English suitable for a non-medical reader.";

  const items = (report.results || []).map((row, index) => ({
    index,
    testName: row.displayTestName || row.rawTestName,
    valueRaw: row.valueRaw || "",
    unit: row.unitNormalized || row.unitRaw || "MISSING",
    printedReferenceRange: row.referenceRangeRaw || "MISSING",
    statusFromBackend: row.evaluationStatus,
    backendReason: row.evaluationReason || "",
    needsManualCheck: Boolean(row.needsManualCheck),
  }));

  return {
    outputLanguage: targetLang,
    reportTitle: report.title,
    category: report.category,
    extractionMethod: report.sourceFile?.extractionMethod || "unknown",
    items,
  };
}

/**
 * Validates and hardens Gemini's JSON output before caching or returning it.
 * - Rejects missing/malformed required fields.
 * - Forces statusFromBackend and resultId strictly from our DB report rows.
 * - Injects static educational disclaimer and NEEDS_REVIEW notice server-side.
 */
export function validateExplanationJson(parsed, report, language, modelUsed = "") {
  if (!parsed || typeof parsed !== "object") {
    throw createServiceError("AI returned an empty or non-object response.", 502);
  }

  const summary = typeof parsed.summary === "string" ? parsed.summary.trim() : "";
  if (summary.length < 15) {
    throw createServiceError("AI response is missing a valid educational summary.", 502);
  }

  const glossary = Array.isArray(parsed.glossary)
    ? parsed.glossary
        .filter(
          (g) =>
            g &&
            typeof g.term === "string" &&
            g.term.trim() &&
            typeof g.simpleMeaning === "string" &&
            g.simpleMeaning.trim()
        )
        .slice(0, 12)
        .map((g) => ({
          term: g.term.trim().slice(0, 80),
          simpleMeaning: g.simpleMeaning.trim().slice(0, 400),
        }))
    : [];

  const reportRows = report.results || [];
  const rawItems = Array.isArray(parsed.itemExplanations) ? parsed.itemExplanations : [];
  if (!rawItems.length && reportRows.length > 0) {
    throw createServiceError("AI response omitted per-test explanations.", 502);
  }

  const itemByIndex = new Map();
  for (const item of rawItems) {
    if (
      item &&
      Number.isInteger(item.index) &&
      item.index >= 0 &&
      item.index < reportRows.length &&
      typeof item.explanation === "string" &&
      item.explanation.trim()
    ) {
      itemByIndex.set(item.index, item.explanation.trim().slice(0, 600));
    }
  }

  const itemExplanations = reportRows.map((row, idx) => ({
    resultId: row._id || null,
    testName: row.displayTestName || row.rawTestName,
    // Strictly echo deterministic backend status — NEVER trust LLM status
    statusFromBackend: row.evaluationStatus,
    explanation:
      itemByIndex.get(idx) ||
      (language === "hi"
        ? "इस परीक्षण के लिए सरल व्याख्या उपलब्ध नहीं थी। कृपया मूल रिपोर्ट और डॉक्टर से परामर्श लें।"
        : "No individual explanation was returned for this test. Please refer to the original report and a healthcare professional."),
  }));

  const doctorQuestions = Array.isArray(parsed.doctorQuestions)
    ? parsed.doctorQuestions
        .filter((q) => typeof q === "string" && q.trim().length >= 5)
        .slice(0, 8)
        .map((q) => q.trim().slice(0, 300))
    : [];

  if (!doctorQuestions.length) {
    throw createServiceError("AI response omitted doctor discussion questions.", 502);
  }

  const needsReviewCount = reportRows.filter(
    (r) => r.evaluationStatus === "NEEDS_REVIEW"
  ).length;

  let reviewNotice = "";
  if (needsReviewCount > 0) {
    reviewNotice =
      language === "hi"
        ? `इस रिपोर्ट में ${needsReviewCount} परिणाम NEEDS_REVIEW के रूप में चिह्नित हैं (मान, यूनिट या रेफरेंस रेंज अधूरी/अस्पष्ट हो सकती है)। कृपया उन्हें मूल रिपोर्ट से जांच लें।`
        : `${needsReviewCount} result(s) in this report are marked NEEDS_REVIEW because the value, unit, or printed reference range was missing, ambiguous, or uncertain. Verify them against the original report before relying on this explanation.`;
  }

  return {
    language,
    summary: summary.slice(0, 1500),
    disclaimer:
      language === "hi" ? EDUCATIONAL_DISCLAIMER_HI : EDUCATIONAL_DISCLAIMER_EN,
    reviewNotice,
    glossary,
    itemExplanations,
    doctorQuestions,
    modelUsed,
    generatedAt: new Date(),
  };
}

function mapGeminiError(error) {
  if (error.statusCode) return error;

  const status = error?.status || error?.response?.status;
  const msg = String(error?.message || "Unknown Gemini API error");

  if (status === 429 || /quota|rate.?limit|resource_exhausted/i.test(msg)) {
    return createServiceError(
      "Gemini API quota or rate limit was reached. Your report data is safe — please try generating the explanation again later.",
      429
    );
  }
  if (status === 401 || status === 403 || /api.?key/i.test(msg)) {
    return createServiceError(
      "Gemini API authentication failed. Please verify GEMINI_API_KEY in server/.env.",
      503
    );
  }
  if (/timeout|timed out/i.test(msg)) {
    return createServiceError(
      "Gemini AI took too long to respond. Please try again in a moment.",
      504
    );
  }

  return createServiceError(
    `AI explanation service is temporarily unavailable (${msg.slice(0, 160)}).`,
    502
  );
}

/**
 * Generates and validates an English or Hindi educational explanation using Gemini.
 */
export async function generateReportExplanation({ report, language = "en" }) {
  if (!isGeminiConfigured()) {
    throw createServiceError(
      "GEMINI_API_KEY is not configured in server/.env. Core report features still work normally.",
      503
    );
  }

  const lang = language === "hi" ? "hi" : "en";
  const payload = buildPromptPayload(report, lang);

  const userPrompt = [
    `Explain this synthetic laboratory report for educational understanding in: ${payload.outputLanguage}`,
    "Keep the summary to 2-4 simple sentences.",
    "Include 3-6 helpful glossary terms and 4-6 practical questions to discuss with a doctor.",
    "Return an itemExplanations entry for every item index provided.",
    "Verified backend data (JSON):",
    JSON.stringify(payload, null, 2),
  ].join("\n\n");

  const ai = new GoogleGenAI({ apiKey: env.geminiApiKey });
  let timeoutId;

  try {
    const response = await Promise.race([
      ai.models.generateContent({
        model: env.geminiModel,
        contents: userPrompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA,
          temperature: 0.2,
        },
      }),
      new Promise((_, reject) => {
        timeoutId = setTimeout(
          () => reject(createServiceError("Gemini API request timed out.", 504)),
          env.geminiTimeoutMs
        );
      }),
    ]);

    const rawText = typeof response?.text === "string" ? response.text.trim() : "";
    if (!rawText) {
      throw createServiceError("Gemini returned an empty response.", 502);
    }

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      throw createServiceError("Gemini returned malformed JSON that failed validation.", 502);
    }

    return validateExplanationJson(parsed, report, lang, env.geminiModel);
  } catch (error) {
    throw mapGeminiError(error);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}
