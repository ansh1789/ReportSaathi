import mongoose from "mongoose";

const originalExtractedSchema = new mongoose.Schema(
  {
    rawTestName: { type: String, default: "" },
    valueRaw: { type: String, default: "" },
    unitRaw: { type: String, default: "" },
    referenceRangeRaw: { type: String, default: "" },
  },
  { _id: false }
);

const resultRowSchema = new mongoose.Schema(
  {
    canonicalKey: { type: String, default: null, index: true },
    rawTestName: { type: String, required: true, trim: true },
    displayTestName: { type: String, default: "" },
    valueRaw: { type: String, default: "" },
    valueNumeric: { type: Number, default: null },
    unitRaw: { type: String, default: "" },
    unitNormalized: { type: String, default: "" },
    referenceRangeRaw: { type: String, default: "" },
    referenceLow: { type: Number, default: null },
    referenceHigh: { type: Number, default: null },
    rangeOperator: {
      type: String,
      enum: ["between", "lt", "lte", "gt", "gte", "unknown"],
      default: "unknown",
    },
    evaluationStatus: {
      type: String,
      enum: ["LOW", "NORMAL", "HIGH", "NEEDS_REVIEW"],
      default: "NEEDS_REVIEW",
    },
    evaluationReason: { type: String, default: "" },
    confidence: { type: Number, min: 0, max: 1, default: null },
    needsManualCheck: { type: Boolean, default: false },
    manuallyCorrected: { type: Boolean, default: false },
    correctedAt: { type: Date, default: null },
    originalExtracted: { type: originalExtractedSchema, default: null },
  },
  { _id: true }
);

const glossaryItemSchema = new mongoose.Schema(
  {
    term: { type: String, required: true },
    simpleMeaning: { type: String, required: true },
  },
  { _id: false }
);

const itemExplanationSchema = new mongoose.Schema(
  {
    resultId: { type: mongoose.Schema.Types.ObjectId, default: null },
    testName: { type: String, required: true },
    statusFromBackend: {
      type: String,
      enum: ["LOW", "NORMAL", "HIGH", "NEEDS_REVIEW"],
      required: true,
    },
    explanation: { type: String, required: true },
  },
  { _id: false }
);

const explanationSchema = new mongoose.Schema(
  {
    language: { type: String, enum: ["en", "hi"], required: true },
    summary: { type: String, required: true },
    disclaimer: { type: String, required: true },
    reviewNotice: { type: String, default: "" },
    glossary: { type: [glossaryItemSchema], default: [] },
    itemExplanations: { type: [itemExplanationSchema], default: [] },
    doctorQuestions: { type: [String], default: [] },
    modelUsed: { type: String, default: "" },
    generatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const reportSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Report title is required"],
      trim: true,
      maxlength: [160, "Title cannot exceed 160 characters"],
    },
    category: {
      type: String,
      enum: ["cbc", "glucose", "lipid", "other"],
      default: "other",
    },
    labName: {
      type: String,
      default: "",
      trim: true,
    },
    reportDate: {
      type: Date,
      default: null,
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
    isDemoData: {
      type: Boolean,
      default: false,
    },
    sourceFile: {
      originalName: { type: String, default: "" },
      mimeType: { type: String, default: "" },
      sizeBytes: { type: Number, default: 0 },
      pageCount: { type: Number, default: 0 },
      extractionMethod: {
        type: String,
        enum: ["pymupdf", "tesseract_ocr", "hybrid", "manual"],
        default: "pymupdf",
      },
    },
    extractionMeta: {
      overallConfidence: { type: Number, min: 0, max: 1, default: null },
      warnings: { type: [String], default: [] },
      rawTextPreview: { type: String, default: "" },
      extractedAt: { type: Date, default: null },
    },
    reviewStatus: {
      type: String,
      enum: ["NEEDS_REVIEW", "REVIEWED"],
      default: "NEEDS_REVIEW",
    },
    summaryCounts: {
      low: { type: Number, default: 0 },
      normal: { type: Number, default: 0 },
      high: { type: Number, default: 0 },
      needsReview: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
    },
    results: {
      type: [resultRowSchema],
      default: [],
    },
    explanations: {
      en: { type: explanationSchema, default: null },
      hi: { type: explanationSchema, default: null },
    },
    explanationsStale: {
      type: Boolean,
      default: false,
    },
    lastCorrectedAt: {
      type: Date,
      default: null,
    },
    correctionCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

reportSchema.index({ userId: 1, reportDate: -1, createdAt: -1 });

reportSchema.methods.recalculateSummaryCounts = function recalculateSummaryCounts() {
  const counts = { low: 0, normal: 0, high: 0, needsReview: 0, total: this.results.length };
  for (const row of this.results) {
    if (row.evaluationStatus === "LOW") counts.low += 1;
    else if (row.evaluationStatus === "NORMAL") counts.normal += 1;
    else if (row.evaluationStatus === "HIGH") counts.high += 1;
    else counts.needsReview += 1;
  }
  this.summaryCounts = counts;
  return counts;
};

reportSchema.pre("save", function preSave(next) {
  this.recalculateSummaryCounts();
  next();
});

const Report = mongoose.model("Report", reportSchema);

export default Report;
