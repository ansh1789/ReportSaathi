"""
Generates fictional, synthetic CBC and Blood Glucose laboratory reports
for ReportSaathi academic demonstration and extraction testing.

NO REAL PATIENT INFORMATION IS USED.

Outputs (written into sample-data/generated/ and sample-data/expected/):
  - cbc_2025_10_15.pdf          (digital PDF)
  - cbc_2026_01_20.pdf          (digital PDF, follow-up date for comparison)
  - glucose_2025_11_10.pdf      (digital PDF)
  - glucose_2026_02_18.pdf      (digital PDF, follow-up date + HbA1c)
  - cbc_scanned_sample.png      (raster PNG simulating a scanned report)
  - cbc_scanned_sample.pdf      (image-only PDF to verify OCR fallback)
"""

import json
from pathlib import Path
import pymupdf

ROOT = Path(__file__).resolve().parent
OUT_DIR = ROOT / "generated"
EXP_DIR = ROOT / "expected"

REPORTS = [
    {
        "slug": "cbc_2025_10_15",
        "title": "Complete Blood Count (CBC)",
        "category": "cbc",
        "lab_name": "Sunrise Synthetic Diagnostics Lab",
        "patient": "Ansh Goel (Fictional Demo)",
        "date": "2025-10-15",
        "sample_id": "DEMO-CBC-001",
        "rows": [
            ("Hemoglobin", "11.4", "g/dL", "13.0 - 17.0"),
            ("WBC Count", "11.8", "x10^3/uL", "4.0 - 11.0"),
            ("RBC Count", "4.6", "x10^6/uL", "4.5 - 5.9"),
            ("Platelet Count", "245", "x10^3/uL", "150 - 410"),
            ("Hematocrit", "36.2", "%", "40.0 - 50.0"),
            ("MCV", "86.0", "fL", "80.0 - 100.0"),
        ],
    },
    {
        "slug": "cbc_2026_01_20",
        "title": "Complete Blood Count (CBC)",
        "category": "cbc",
        "lab_name": "Sunrise Synthetic Diagnostics Lab",
        "patient": "Ansh Goel (Fictional Demo)",
        "date": "2026-01-20",
        "sample_id": "DEMO-CBC-002",
        "rows": [
            ("Hemoglobin", "13.4", "g/dL", "13.0 - 17.0"),
            ("WBC Count", "7.6", "x10^3/uL", "4.0 - 11.0"),
            ("RBC Count", "4.9", "x10^6/uL", "4.5 - 5.9"),
            ("Platelet Count", "268", "x10^3/uL", "150 - 410"),
            ("Hematocrit", "41.8", "%", "40.0 - 50.0"),
            ("MCV", "88.2", "fL", "80.0 - 100.0"),
        ],
    },
    {
        "slug": "glucose_2025_11_10",
        "title": "Blood Glucose Panel",
        "category": "glucose",
        "lab_name": "Metro Synthetic Pathology Lab",
        "patient": "Ansh Goel (Fictional Demo)",
        "date": "2025-11-10",
        "sample_id": "DEMO-GLU-001",
        "rows": [
            ("Fasting Blood Glucose", "118", "mg/dL", "70 - 99"),
            ("Post Prandial Glucose", "156", "mg/dL", "70 - 140"),
            ("HbA1c", "6.1", "%", "< 5.7"),
        ],
    },
    {
        "slug": "glucose_2026_02_18",
        "title": "Blood Glucose Panel",
        "category": "glucose",
        "lab_name": "Metro Synthetic Pathology Lab",
        "patient": "Ansh Goel (Fictional Demo)",
        "date": "2026-02-18",
        "sample_id": "DEMO-GLU-002",
        "rows": [
            ("Fasting Blood Glucose", "94", "mg/dL", "70 - 99"),
            ("Post Prandial Glucose", "132", "mg/dL", "70 - 140"),
            ("HbA1c", "5.5", "%", "< 5.7"),
        ],
    },
]


def render_report_pdf(report: dict, output_path: Path):
    doc = pymupdf.open()
    page = doc.new_page(width=595, height=842)  # A4 portrait

    # Subtle header band
    page.draw_rect(pymupdf.Rect(36, 36, 559, 108), color=(0.05, 0.58, 0.53), fill=(0.94, 0.99, 0.98))
    page.insert_text((50, 62), report["lab_name"], fontsize=16, fontname="hebo", color=(0.06, 0.09, 0.16))
    page.insert_text((50, 82), report["title"], fontsize=12, fontname="helv", color=(0.05, 0.46, 0.43))
    page.insert_text(
        (50, 98),
        "SYNTHETIC DEMO REPORT - NOT REAL PATIENT DATA",
        fontsize=9,
        fontname="hebo",
        color=(0.75, 0.15, 0.15),
    )

    # Metadata block
    y = 138
    page.insert_text((44, y), f"Patient Name: {report['patient']}", fontsize=10, fontname="helv")
    page.insert_text((360, y), f"Report Date: {report['date']}", fontsize=10, fontname="helv")
    y += 18
    page.insert_text((44, y), f"Sample ID: {report['sample_id']}", fontsize=10, fontname="helv")
    page.insert_text((360, y), "Age / Sex: 28 / Demo", fontsize=10, fontname="helv")

    # Table header
    y += 34
    col_x = [44, 240, 325, 425]
    page.draw_rect(pymupdf.Rect(36, y - 15, 559, y + 10), color=(0.8, 0.84, 0.88), fill=(0.94, 0.96, 0.98))
    headers = ["Test Name", "Result", "Unit", "Reference Range"]
    for x, h in zip(col_x, headers):
        page.insert_text((x, y), h, fontsize=10, fontname="hebo", color=(0.15, 0.22, 0.3))

    y += 28
    for idx, (name, value, unit, ref_range) in enumerate(report["rows"]):
        if idx % 2 == 1:
            page.draw_rect(pymupdf.Rect(36, y - 14, 559, y + 10), fill=(0.98, 0.99, 1.0))
        page.insert_text((col_x[0], y), name, fontsize=10.5, fontname="helv", color=(0.1, 0.14, 0.2))
        page.insert_text((col_x[1], y), value, fontsize=10.5, fontname="hebo", color=(0.1, 0.14, 0.2))
        page.insert_text((col_x[2], y), unit, fontsize=10, fontname="helv", color=(0.28, 0.33, 0.41))
        page.insert_text((col_x[3], y), ref_range, fontsize=10, fontname="helv", color=(0.28, 0.33, 0.41))
        y += 28

    # Footer disclaimer
    page.draw_line((36, 760), (559, 760), color=(0.8, 0.84, 0.88), width=1)
    page.insert_text(
        (44, 780),
        "Educational demonstration only. ReportSaathi does not provide medical diagnosis or treatment advice.",
        fontsize=8.5,
        fontname="helv",
        color=(0.39, 0.45, 0.55),
    )

    doc.save(str(output_path))
    doc.close()


def render_scanned_variants(source_pdf: Path, png_path: Path, scanned_pdf_path: Path):
    """Renders the first digital CBC PDF page to a raster PNG and a compact image-only PDF."""
    src = pymupdf.open(str(source_pdf))
    pix = src[0].get_pixmap(dpi=180)
    pix.save(str(png_path))
    jpeg_bytes = pix.tobytes("jpeg", jpg_quality=85)
    src.close()

    img_doc = pymupdf.open()
    page = img_doc.new_page(width=pix.width * 72 / 180, height=pix.height * 72 / 180)
    page.insert_image(page.rect, stream=jpeg_bytes)
    img_doc.save(str(scanned_pdf_path), deflate=True)
    img_doc.close()


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    EXP_DIR.mkdir(parents=True, exist_ok=True)

    for report in REPORTS:
        pdf_path = OUT_DIR / f"{report['slug']}.pdf"
        render_report_pdf(report, pdf_path)

        expected = {
            "slug": report["slug"],
            "category": report["category"],
            "detectedDate": report["date"],
            "labName": report["lab_name"],
            "items": [
                {
                    "rawTestName": r[0],
                    "valueRaw": r[1],
                    "unitRaw": r[2],
                    "referenceRangeRaw": r[3],
                }
                for r in report["rows"]
            ],
        }
        (EXP_DIR / f"{report['slug']}.json").write_text(
            json.dumps(expected, indent=2), encoding="utf-8"
        )
        print(f"[Generated] {pdf_path.name} + expected/{report['slug']}.json")

    cbc_first = OUT_DIR / "cbc_2025_10_15.pdf"
    render_scanned_variants(
        cbc_first,
        OUT_DIR / "cbc_scanned_sample.png",
        OUT_DIR / "cbc_scanned_sample.pdf",
    )
    print("[Generated] cbc_scanned_sample.png + cbc_scanned_sample.pdf (image-only OCR fixtures)")


if __name__ == "__main__":
    main()
