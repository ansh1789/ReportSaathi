import io
import shutil
from typing import Tuple, List
from PIL import Image, ImageOps, ImageFilter
from app.config import TESSERACT_CMD


class TesseractUnavailableError(RuntimeError):
    """Raised when the native Tesseract OCR binary is not installed or configured."""


def _configure_pytesseract():
    import pytesseract

    if TESSERACT_CMD:
        pytesseract.pytesseract.tesseract_cmd = TESSERACT_CMD
        return pytesseract

    found = shutil.which("tesseract")
    if found:
        pytesseract.pytesseract.tesseract_cmd = found
        return pytesseract

    # Check common Windows install paths as a convenience fallback
    for candidate in (
        r"C:\Program Files\Tesseract-OCR\tesseract.exe",
        r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
    ):
        import os

        if os.path.exists(candidate):
            pytesseract.pytesseract.tesseract_cmd = candidate
            return pytesseract

    raise TesseractUnavailableError(
        "Tesseract OCR binary is not installed. On Windows run: "
        "winget install UB-Mannheim.TesseractOCR (or set TESSERACT_CMD in doc-service/.env)."
    )


def preprocess_image(image: Image.Image) -> Image.Image:
    """
    Lightweight preprocessing for scanned lab reports:
    grayscale conversion, upscaling small scans, autocontrast, and gentle sharpening.
    """
    gray = ImageOps.grayscale(image)
    width, height = gray.size
    if width < 1400:
        scale = min(2.0, 1400.0 / max(1, width))
        gray = gray.resize((int(width * scale), int(height * scale)), Image.Resampling.LANCZOS)

    contrasted = ImageOps.autocontrast(gray, cutoff=1)
    sharpened = contrasted.filter(ImageFilter.SHARPEN)
    return sharpened


def extract_text_from_image_bytes(image_bytes: bytes) -> Tuple[str, float, List[str]]:
    """
    Runs Tesseract OCR on raw image bytes (PNG/JPG/rendered PDF page).
    Returns (text, mean_confidence_0_to_1, warnings).
    """
    warnings: List[str] = []
    pytesseract = _configure_pytesseract()

    try:
        image = Image.open(io.BytesIO(image_bytes))
        image.load()
    except Exception as exc:
        raise ValueError(f"Unreadable or corrupt image file: {exc}") from exc

    processed = preprocess_image(image)
    # PSM 6 assumes a uniform block of text/table lines
    config = "--oem 3 --psm 6"

    data = pytesseract.image_to_data(
        processed, config=config, output_type=pytesseract.Output.DICT
    )

    lines_map: dict[Tuple[int, int, int], List[str]] = {}
    confidences: List[float] = []

    count = len(data.get("text", []))
    for i in range(count):
        word = (data["text"][i] or "").strip()
        conf_raw = str(data["conf"][i])
        try:
            conf_val = float(conf_raw)
        except ValueError:
            conf_val = -1.0

        if not word:
            continue

        if conf_val >= 0:
            confidences.append(conf_val / 100.0)

        key = (data["block_num"][i], data["par_num"][i], data["line_num"][i])
        lines_map.setdefault(key, []).append(word)

    text_lines = [" ".join(words) for _, words in sorted(lines_map.items())]
    text = "\n".join(text_lines)

    # Fallback to image_to_string if word grouping was empty
    if not text.strip():
        text = pytesseract.image_to_string(processed, config=config)

    mean_conf = round(sum(confidences) / len(confidences), 3) if confidences else 0.0
    if not text.strip():
        warnings.append("OCR produced no readable text. Image may be blank or too blurry.")
    elif mean_conf < 0.7:
        warnings.append(
            f"OCR confidence is low ({int(mean_conf * 100)}%). Carefully review all extracted values."
        )

    return text, mean_conf, warnings
