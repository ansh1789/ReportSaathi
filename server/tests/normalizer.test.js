import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeTestName,
  normalizeUnit,
  parseNumericValue,
} from "../src/services/normalizer.js";

test("normalizes common CBC and Glucose aliases to canonical keys", () => {
  assert.equal(normalizeTestName("Hb (Hemoglobin)").canonicalKey, "hemoglobin");
  assert.equal(normalizeTestName("Haemoglobin").canonicalKey, "hemoglobin");
  assert.equal(normalizeTestName("FBS").canonicalKey, "glucose_fasting");
  assert.equal(normalizeTestName("Fasting Blood Glucose").canonicalKey, "glucose_fasting");
  assert.equal(normalizeTestName("HbA1c").canonicalKey, "hba1c");
  assert.equal(normalizeTestName("TLC").canonicalKey, "wbc");
});

test("returns null canonicalKey for unknown tests without guessing", () => {
  const res = normalizeTestName("Mystery Marker XYZ");
  assert.equal(res.canonicalKey, null);
  assert.equal(res.displayTestName, "Mystery Marker XYZ");
});

test("normalizes unit spelling/casing without converting scales", () => {
  assert.equal(normalizeUnit("gm/dl"), "g/dL");
  assert.equal(normalizeUnit("g/dl"), "g/dL");
  assert.equal(normalizeUnit("mg/dl"), "mg/dL");
  assert.equal(normalizeUnit("mmol/l"), "mmol/L"); // stays mmol/L — NO silent conversion
  assert.equal(normalizeUnit("10^3/µL"), "x10^3/uL");
  assert.equal(normalizeUnit("x10^3/ul"), "x10^3/uL");
  assert.equal(normalizeUnit(""), "");
});

test("parses valid numeric strings and rejects invalid tokens", () => {
  assert.equal(parseNumericValue("13.4"), 13.4);
  assert.equal(parseNumericValue("1,250"), 1250);
  assert.equal(parseNumericValue("0"), 0);
  assert.equal(parseNumericValue(""), null);
  assert.equal(parseNumericValue("N/A"), null);
  assert.equal(parseNumericValue("13..5"), null);
  assert.equal(parseNumericValue("11.4 g/dL"), null);
});
