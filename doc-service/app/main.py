import shutil
from fastapi import Depends, FastAPI, File, HTTPException, UploadFile, status
from app.config import TESSERACT_CMD
from app.schemas import ExtractionResponse
from app.security import verify_internal_key
from app.extractors.pdf_extractor import extract_text_from_pdf_bytes
from app.extractors.ocr_extractor import (
    TesseractUnavailableError,
    extract_text_from_image_bytes,
)
from app.extractors.lab_parser import parse_lab_report_text

MAX_FILE_BYTES = 10 * 1024 * 1024  # 10 MB

app = FastAPI(
    title="ReportSaathi Document Processing Service",
    description="Internal extraction microservice using PyMuPDF and Tesseract OCR.",
    version="0.2.0",
)


def check_pymupdf() -> dict:
    try:
        import pymupdf

        return {
            "available": True,
            "version": f"PyMuPDF {pymupdf.version[0]} (MuPDF {pymupdf.version[1]})",
        }
    except Exception as exc:
        return {"available": False, "error": str(exc)}


def check_tesseract() -> dict:
    try:
        import pytesseract

        if TESSERACT_CMD:
            pytesseract.pytesseract.tesseract_cmd = TESSERACT_CMD
        elif not shutil.which("tesseract"):
            for candidate in (
                r"C:\Program Files\Tesseract-OCR\tesseract.exe",
                r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
            ):
                import os

                if os.path.exists(candidate):
                    pytesseract.pytesseract.tesseract_cmd = candidate
                    break
            else:
                return {
                    "available": False,
                    "error": "tesseract binary not found in PATH and TESSERACT_CMD is not set",
                }

        version = str(pytesseract.get_tesseract_version())
        return {
            "available": True,
            "version": version,
            "command": pytesseract.pytesseract.tesseract_cmd,
        }
    except Exception as exc:
        return {"available": False, "error": str(exc)}


def _sniff_file_kind(filename: str, content: bytes) -> str:
    """Validates actual file magic bytes rather than trusting filename/MIME alone."""
    lower = (filename or "").lower()
    if content.startswith(b"%PDF-"):
        return "pdf"
    if content.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image"
    if content.startswith(b"\xff\xd8\xff"):
        return "image"
    raise ValueError(
        f"Unsupported or corrupt file signature for '{lower or 'upload'}'. "
        "Only valid PDF, PNG, and JPG/JPEG files are accepted."
    )


@app.get("/")
def root():
    return {
        "service": "reportsaathi-doc-service",
        "stage": "Stage 5 — Document Upload & Extraction",
        "healthEndpoint": "/health",
        "extractEndpoint": "POST /internal/extract",
    }


@app.get("/health")
def health_check():
    pymupdf_status = check_pymupdf()
    tesseract_status = check_tesseract()
    overall = "ok" if pymupdf_status["available"] else "degraded"

    return {
        "service": "reportsaathi-doc-service",
        "status": overall,
        "dependencies": {
            "pymupdf": pymupdf_status,
            "tesseract": tesseract_status,
        },
    }


@app.post(
    "/internal/extract",
    response_model=ExtractionResponse,
    dependencies=[Depends(verify_internal_key)],
)
async def extract_report(file: UploadFile = File(...)):
    content = await file.read()
    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if len(content) > MAX_FILE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Uploaded file exceeds the 10 MB limit.",
        )

    try:
        kind = _sniff_file_kind(file.filename or "", content)
        if kind == "pdf":
            raw_text, method, page_count, base_conf, extract_warnings = (
                extract_text_from_pdf_bytes(content)
            )
        else:
            raw_text, base_conf, extract_warnings = extract_text_from_image_bytes(content)
            method = "tesseract_ocr"
            page_count = 1
    except TesseractUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    items, detected_date, detected_lab, parse_warnings = parse_lab_report_text(
        raw_text, base_confidence=base_conf
    )
    all_warnings = extract_warnings + parse_warnings

    if items:
        overall_conf = round(sum(it.confidence for it in items) / len(items), 3)
    else:
        overall_conf = 0.0

    return ExtractionResponse(
        extractionMethod=method,
        pageCount=page_count,
        detectedDate=detected_date,
        detectedLab=detected_lab,
        items=items,
        warnings=all_warnings,
        overallConfidence=overall_conf,
        rawTextPreview=raw_text[:2000],
    )
