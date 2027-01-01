export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

export const EDUCATIONAL_DISCLAIMER =
  "ReportSaathi is an educational demonstration project. It does not provide medical diagnosis or treatment advice. Consult a qualified healthcare professional for interpretation of medical reports.";

export const EDUCATIONAL_DISCLAIMER_HI =
  "ReportSaathi एक शैक्षणिक डेमो प्रोजेक्ट है। यह चिकित्सा निदान या उपचार की सलाह नहीं देता। किसी भी मेडिकल रिपोर्ट की व्याख्या के लिए योग्य डॉक्टर या स्वास्थ्य विशेषज्ञ से परामर्श लें।";

export const ACCEPTED_UPLOAD_TYPES = ["application/pdf", "image/png", "image/jpeg"];
export const ACCEPTED_EXTENSIONS = [".pdf", ".png", ".jpg", ".jpeg"];
export const MAX_UPLOAD_SIZE_MB = 10;

export const STATUS_META = {
  LOW: {
    label: "LOW",
    labelHi: "कम",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
    dotClass: "bg-blue-500",
  },
  NORMAL: {
    label: "NORMAL",
    labelHi: "सामान्य",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dotClass: "bg-emerald-500",
  },
  HIGH: {
    label: "HIGH",
    labelHi: "अधिक",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    dotClass: "bg-rose-500",
  },
  NEEDS_REVIEW: {
    label: "NEEDS REVIEW",
    labelHi: "समीक्षा आवश्यक",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    dotClass: "bg-amber-500",
  },
};

export const STAGE_NOTES = {
  auth: "Authentication & MongoDB Atlas integration will be connected in Stage 4.",
  upload: "FastAPI PyMuPDF + Tesseract OCR extraction connects in Stage 5.",
  evaluation: "Deterministic rangeEvaluator.js classification connects in Stage 6.",
  gemini: "Google Gemini bilingual (EN/HI) explanations connect in Stage 7.",
  comparison: "Unit-safe comparator.js & live history charts connect in Stage 8.",
};
