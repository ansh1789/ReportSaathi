from typing import List, Tuple
import pymupdf
from app.extractors.ocr_extractor import (
    TesseractUnavailableError,
    extract_text_from_image_bytes,
)

# Minimum non-whitespace characters per page to treat a PDF page as digital text
MIN_DIGITAL_CHARS = 40


def _reconstruct_lines_from_words(page: pymupdf.Page, y_tolerance: float = 4.0) -> str:
    """
    Groups PyMuPDF words by vertical position so tabular columns stay on the
    same line separated by double spaces (preserving clear column boundaries).
    """
    words = page.get_text("words")  # (x0, y0, x1, y1, word, block, line, word_no)
    if not words:
        return page.get_text("text") or ""

    # Sort primarily by vertical midpoint, then left x0
    sorted_words = sorted(words, key=lambda w: (round(((w[1] + w[3]) / 2.0) / y_tolerance), w[0]))

    rows: List[List[tuple]] = []
    for w in sorted_words:
        mid_y = (w[1] + w[3]) / 2.0
        if not rows:
            rows.append([w])
            continue
        prev_mid_y = (rows[-1][0][1] + rows[-1][0][3]) / 2.0
        if abs(mid_y - prev_mid_y) <= y_tolerance:
            rows[-1].append(w)
        else:
            rows.append([w])

    output_lines: List[str] = []
    for row in rows:
        row_sorted = sorted(row, key=lambda w: w[0])
        parts: List[str] = []
        prev_x1 = None
        for w in row_sorted:
            if prev_x1 is not None:
                gap = w[0] - prev_x1
                # Insert a column separator for wide horizontal gaps
                parts.append("  |  " if gap >= 18 else " ")
            parts.append(w[4])
            prev_x1 = w[2]
        output_lines.append("".join(parts).strip())

    return "\n".join(output_lines)


def extract_text_from_pdf_bytes(pdf_bytes: bytes) -> Tuple[str, str, int, float, List[str]]:
    """
    Extracts text from a PDF using PyMuPDF first. If a page has sparse/no text
    (likely scanned), falls back to Tesseract OCR for that page.
    Returns (combined_text, method, page_count, confidence, warnings).
    """
    warnings: List[str] = []
    try:
        doc = pymupdf.open(stream=pdf_bytes, filetype="pdf")
    except Exception as exc:
        raise ValueError(f"Invalid or corrupt PDF file: {exc}") from exc

    if doc.page_count == 0:
        doc.close()
        raise ValueError("PDF document contains no pages.")

    used_digital = False
    used_ocr = False
    page_texts: List[str] = []
    confidences: List[float] = []
    ocr_unavailable_message = None

    try:
        for idx, page in enumerate(doc):
            digital_text = _reconstruct_lines_from_words(page)
            non_ws_len = len("".join(digital_text.split()))

            if non_ws_len >= MIN_DIGITAL_CHARS:
                used_digital = True
                page_texts.append(digital_text)
                confidences.append(0.95)
            else:
                # Sparse/empty text layer -> render page to PNG and OCR
                try:
                    pix = page.get_pixmap(dpi=250)
                    ocr_text, ocr_conf, ocr_warns = extract_text_from_image_bytes(
                        pix.tobytes("png")
                    )
                    used_ocr = True
                    page_texts.append(ocr_text)
                    confidences.append(ocr_conf)
                    warnings.extend([f"Page {idx + 1}: {w}" for w in ocr_warns])
                except TesseractUnavailableError as exc:
                    ocr_unavailable_message = str(exc)
                    warnings.append(
                        f"Page {idx + 1} appears to be scanned/image-only and could not be OCR'd "
                        f"because Tesseract is unavailable."
                    )
    finally:
        page_count = doc.page_count
        doc.close()

    if not used_digital and not used_ocr and ocr_unavailable_message:
        raise TesseractUnavailableError(ocr_unavailable_message)

    if used_digital and used_ocr:
        method = "hybrid"
    elif used_ocr:
        method = "tesseract_ocr"
    else:
        method = "pymupdf"

    combined_text = "\n\n".join(page_texts)
    mean_conf = round(sum(confidences) / len(confidences), 3) if confidences else 0.0
    return combined_text, method, page_count, mean_conf, warnings
