import re
from datetime import datetime
from typing import List, Optional, Tuple
from app.schemas import ExtractedTestItem

# Lines containing these keywords are headers, metadata, or disclaimers — not test rows
SKIP_LINE_PATTERNS = [
    r"\btest\s+name\b",
    r"\bparameter\b",
    r"\binvestigation\b",
    r"\breference\s+range\b",
    r"\bbiological\s+ref",
    r"\bpatient\s+name\b",
    r"\breport\s+date\b",
    r"\bsample\s+id\b",
    r"\bage\s*/?\s*sex\b",
    r"\breferred\s+by\b",
    r"\bend\s+of\s+report\b",
    r"\bsynthetic\s+demo\b",
    r"\beducational\s+demonstration\b",
    r"\bnot\s+real\s+patient\b",
    r"\bpage\s+\d+\s+of\s+\d+\b",
    r"\bdemo\s+laboratory\b",
    r"\breportsaathi\b",
]

DATE_PATTERNS = [
    (r"(?:report\s+date|date)\s*[:\-]?\s*(\d{4}-\d{2}-\d{2})", "%Y-%m-%d"),
    (r"(?:report\s+date|date)\s*[:\-]?\s*(\d{2}/\d{2}/\d{4})", "%d/%m/%Y"),
    (r"(?:report\s+date|date)\s*[:\-]?\s*(\d{2}-\d{2}-\d{4})", "%d-%m-%Y"),
    (r"(?:report\s+date|date)\s*[:\-]?\s*(\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4})", None),
]

VALUE_RE = re.compile(r"^-?\d+(?:\.\d+)?$")
RANGE_RE = re.compile(
    r"^(?:[<>]=?\s*\d+(?:\.\d+)?|\d+(?:\.\d+)?\s*[-–—to]+\s*\d+(?:\.\d+)?)$",
    re.IGNORECASE,
)


def _should_skip_line(line: str) -> bool:
    low = line.lower()
    if len(low) < 4:
        return True
    if re.fullmatch(r"[\-=_*|\s.]+", line):
        return True
    return any(re.search(pat, low) for pat in SKIP_LINE_PATTERNS)


def detect_report_date(text: str) -> Optional[str]:
    for pattern, fmt in DATE_PATTERNS:
        m = re.search(pattern, text, re.IGNORECASE)
        if not m:
            continue
        raw = m.group(1).strip()
        if fmt:
            try:
                return datetime.strptime(raw, fmt).strftime("%Y-%m-%d")
            except ValueError:
                continue
        for candidate_fmt in ("%d %b %Y", "%d %B %Y"):
            try:
                return datetime.strptime(raw, candidate_fmt).strftime("%Y-%m-%d")
            except ValueError:
                continue
    return None


def detect_lab_name(text: str) -> Optional[str]:
    for line in text.splitlines()[:8]:
        clean = line.replace("|", " ").strip()
        if not clean:
            continue
        if re.search(r"\b(lab|laboratory|diagnostics|pathology)\b", clean, re.IGNORECASE):
            if "not real" not in clean.lower():
                return re.sub(r"\s+", " ", clean)[:100]
    return None


def _clean_cell(val: str) -> str:
    return re.sub(r"\s+", " ", val.strip())


def _parse_pipe_row(line: str, base_conf: float) -> Optional[ExtractedTestItem]:
    """
    Parses a column-delimited row produced by PyMuPDF layout grouping:
    Test Name  |  Value  |  Unit  |  Reference Range
    """
    cols = [_clean_cell(c) for c in line.split("|") if _clean_cell(c)]
    if len(cols) < 2:
        return None

    name = cols[0]
    if not re.search(r"[A-Za-z]", name):
        return None

    value_raw = cols[1]
    if not VALUE_RE.match(value_raw.replace(",", "")):
        return None

    unit_raw = cols[2] if len(cols) >= 3 else ""
    ref_raw = cols[3] if len(cols) >= 4 else ""

    # Handle case where OCR/PDF collapsed unit and range or omitted unit
    if len(cols) == 3 and RANGE_RE.match(cols[2]):
        unit_raw = ""
        ref_raw = cols[2]

    conf = base_conf
    if not unit_raw:
        conf = min(conf, 0.72)
    if not ref_raw:
        conf = min(conf, 0.70)

    return ExtractedTestItem(
        rawTestName=name,
        valueRaw=value_raw,
        unitRaw=unit_raw,
        referenceRangeRaw=ref_raw,
        confidence=round(conf, 3),
        lineText=line.strip(),
    )


def _parse_freeform_row(line: str, base_conf: float) -> Optional[ExtractedTestItem]:
    """
    Fallback regex parser for OCR lines without pipe separators, e.g.:
    'Hemoglobin 11.4 g/dL 13.0 - 17.0'
    'HbA1c 5.4 % < 5.7'
    'Fasting Blood Glucose 118 mg/dL 70 - 99'
    """
    compact = _clean_cell(line.replace("|", " "))
    # Pattern: <Test Name> <Numeric Value> <Optional Unit> <Optional Range>
    match = re.match(
        r"^(?P<name>[A-Za-z][A-Za-z0-9\s()/\-,.]{1,45}?)\s+"
        r"(?P<val>\d{1,3}(?:,\d{3})*(?:\.\d+)?|\d+(?:\.\d+)?)\s*"
        r"(?P<rest>.*)$",
        compact,
    )
    if not match:
        return None

    name = _clean_cell(match.group("name"))
    val = match.group("val")
    rest = _clean_cell(match.group("rest"))

    unit_raw = ""
    ref_raw = ""

    # Try locating a trailing reference range (interval or inequality)
    range_match = re.search(
        r"([<>]=?\s*\d+(?:\.\d+)?|\d+(?:\.\d+)?\s*[-–—]\s*\d+(?:\.\d+)?)\s*$",
        rest,
    )
    if range_match:
        ref_raw = _clean_cell(range_match.group(1))
        unit_raw = _clean_cell(rest[: range_match.start()])
    else:
        # Avoid treating random dates/IDs as lab units
        if rest and len(rest) <= 20 and not re.search(r"\d{4}", rest):
            unit_raw = rest

    # Require either a range or a plausible unit token to avoid false positives
    if not ref_raw and not unit_raw:
        return None

    conf = min(base_conf, 0.88)
    if not ref_raw:
        conf = min(conf, 0.65)
    if not unit_raw:
        conf = min(conf, 0.70)

    return ExtractedTestItem(
        rawTestName=name,
        valueRaw=val,
        unitRaw=unit_raw,
        referenceRangeRaw=ref_raw,
        confidence=round(conf, 3),
        lineText=compact,
    )


def parse_lab_report_text(
    text: str, base_confidence: float = 0.9
) -> Tuple[List[ExtractedTestItem], Optional[str], Optional[str], List[str]]:
    """
    Parses extracted text into structured test rows + detected metadata + warnings.
    Does NOT invent reference ranges or units when missing.
    """
    warnings: List[str] = []
    detected_date = detect_report_date(text)
    detected_lab = detect_lab_name(text)

    items: List[ExtractedTestItem] = []
    seen_lines = set()

    for raw_line in text.splitlines():
        line = raw_line.strip()
        if not line or _should_skip_line(line):
            continue

        item = None
        if "|" in line:
            item = _parse_pipe_row(line, base_confidence)
        if item is None:
            item = _parse_freeform_row(line, base_confidence)

        if item:
            dedupe_key = (item.rawTestName.lower(), item.valueRaw)
            if dedupe_key not in seen_lines:
                seen_lines.add(dedupe_key)
                items.append(item)

    if not items:
        warnings.append(
            "No structured lab test rows could be parsed automatically. You can add or correct rows manually."
        )
    else:
        missing_ranges = sum(1 for it in items if not it.referenceRangeRaw)
        missing_units = sum(1 for it in items if not it.unitRaw)
        if missing_ranges:
            warnings.append(
                f"{missing_ranges} row(s) are missing a printed reference range and will require review."
            )
        if missing_units:
            warnings.append(
                f"{missing_units} row(s) are missing a unit and should be verified manually."
            )

    return items, detected_date, detected_lab, warnings
