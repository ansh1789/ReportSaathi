/**
 * Canonical laboratory test name aliases & unit spelling aliases.
 *
 * IMPORTANT PROJECT BOUNDARY:
 * This catalog intentionally stores ZERO reference ranges and ZERO unit
 * conversion factors. All classifications strictly use the reference range
 * printed on the individual report.
 */

export const TEST_CATALOG = [
  {
    canonicalKey: "hemoglobin",
    displayTestName: "Hemoglobin",
    category: "cbc",
    aliases: ["hemoglobin", "haemoglobin", "hb", "hgb", "hb (hemoglobin)"],
  },
  {
    canonicalKey: "wbc",
    displayTestName: "WBC Count",
    category: "cbc",
    aliases: [
      "wbc",
      "wbc count",
      "white blood cell count",
      "total leucocyte count",
      "total leukocyte count",
      "tlc",
    ],
  },
  {
    canonicalKey: "rbc",
    displayTestName: "RBC Count",
    category: "cbc",
    aliases: ["rbc", "rbc count", "red blood cell count", "erythrocyte count"],
  },
  {
    canonicalKey: "platelets",
    displayTestName: "Platelet Count",
    category: "cbc",
    aliases: ["platelet count", "platelets", "plt", "thrombocyte count"],
  },
  {
    canonicalKey: "hematocrit",
    displayTestName: "Hematocrit",
    category: "cbc",
    aliases: ["hematocrit", "haematocrit", "hct", "pcv", "packed cell volume"],
  },
  {
    canonicalKey: "mcv",
    displayTestName: "MCV",
    category: "cbc",
    aliases: ["mcv", "mean corpuscular volume"],
  },
  {
    canonicalKey: "mch",
    displayTestName: "MCH",
    category: "cbc",
    aliases: ["mch", "mean corpuscular hemoglobin"],
  },
  {
    canonicalKey: "mchc",
    displayTestName: "MCHC",
    category: "cbc",
    aliases: ["mchc", "mean corpuscular hemoglobin concentration"],
  },
  {
    canonicalKey: "glucose_fasting",
    displayTestName: "Fasting Blood Glucose",
    category: "glucose",
    aliases: [
      "fasting blood glucose",
      "fasting blood sugar",
      "glucose fasting",
      "glucose (fasting)",
      "fbs",
      "fbg",
    ],
  },
  {
    canonicalKey: "glucose_pp",
    displayTestName: "Post Prandial Glucose",
    category: "glucose",
    aliases: [
      "post prandial glucose",
      "post-prandial glucose",
      "post prandial blood sugar",
      "ppbs",
      "ppbg",
      "glucose pp",
    ],
  },
  {
    canonicalKey: "glucose_random",
    displayTestName: "Random Blood Glucose",
    category: "glucose",
    aliases: ["random blood glucose", "random blood sugar", "rbs", "glucose random"],
  },
  {
    canonicalKey: "hba1c",
    displayTestName: "HbA1c",
    category: "glucose",
    aliases: ["hba1c", "hb a1c", "glycated hemoglobin", "glycosylated hemoglobin"],
  },
];

/**
 * Pure spelling/capitalization normalization map for units.
 * Does NOT convert between different scales (e.g., mg/dL stays mg/dL; mmol/L stays mmol/L).
 */
export const UNIT_SPELLING_ALIASES = {
  "g/dl": "g/dL",
  "gm/dl": "g/dL",
  "gm/dL": "g/dL",
  "g%": "g/dL",
  "g/l": "g/L",
  "mg/dl": "mg/dL",
  "mg%": "mg/dL",
  "mmol/l": "mmol/L",
  "umol/l": "umol/L",
  "µmol/l": "umol/L",
  "%": "%",
  "fl": "fL",
  "pg": "pg",
  "x10^3/ul": "x10^3/uL",
  "10^3/ul": "x10^3/uL",
  "x10^3/µl": "x10^3/uL",
  "10^3/µl": "x10^3/uL",
  "k/ul": "x10^3/uL",
  "thousand/ul": "x10^3/uL",
  "x10^6/ul": "x10^6/uL",
  "10^6/ul": "x10^6/uL",
  "x10^6/µl": "x10^6/uL",
  "10^6/µl": "x10^6/uL",
  "m/ul": "x10^6/uL",
  "million/ul": "x10^6/uL",
  "cells/cumm": "cells/cumm",
  "/cumm": "cells/cumm",
  "iu/l": "IU/L",
  "u/l": "U/L",
};
