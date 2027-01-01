import { TEST_CATALOG, UNIT_SPELLING_ALIASES } from "../config/testCatalog.js";

// Build O(1) lookup map from normalized alias -> catalog entry
const ALIAS_MAP = new Map();
for (const entry of TEST_CATALOG) {
  ALIAS_MAP.set(cleanKeyString(entry.displayTestName), entry);
  for (const alias of entry.aliases) {
    ALIAS_MAP.set(cleanKeyString(alias), entry);
  }
}

function cleanKeyString(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[.,:;()[\]{}]+/g, " ")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Matches a printed test name to a canonical catalog entry (or returns null).
 * Always preserves rawTestName verbatim for audit transparency.
 */
export function normalizeTestName(rawTestName) {
  const cleanedRaw = String(rawTestName || "").replace(/\s+/g, " ").trim();
  const lookup = cleanKeyString(cleanedRaw);
  const match = ALIAS_MAP.get(lookup);

  if (match) {
    return {
      canonicalKey: match.canonicalKey,
      displayTestName: match.displayTestName,
      category: match.category,
    };
  }

  return {
    canonicalKey: null,
    displayTestName: cleanedRaw,
    category: null,
  };
}

/**
 * Normalizes unit spelling/casing ONLY (e.g., 'gm/dl' -> 'g/dL', 'mg/dl' -> 'mg/dL').
 * NEVER performs numerical unit conversion (mg/dL never becomes mmol/L).
 */
export function normalizeUnit(unitRaw) {
  const trimmed = String(unitRaw || "").replace(/\s+/g, "").trim();
  if (!trimmed) return "";

  const lower = trimmed.toLowerCase();
  if (UNIT_SPELLING_ALIASES[lower]) {
    return UNIT_SPELLING_ALIASES[lower];
  }
  return trimmed;
}

/**
 * Normalizes a numeric value string (handles commas like "1,250" or leading/trailing spaces).
 * Rejects malformed tokens like "13..5", "N/A", "12mg", or empty strings -> returns null.
 */
export function parseNumericValue(valueRaw) {
  const cleaned = String(valueRaw ?? "").replace(/,/g, "").trim();
  if (!cleaned) return null;
  if (!/^-?\d+(?:\.\d+)?$/.test(cleaned)) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}
