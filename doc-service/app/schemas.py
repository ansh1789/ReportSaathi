from typing import List, Optional
from pydantic import BaseModel, Field


class ExtractedTestItem(BaseModel):
    rawTestName: str
    valueRaw: str = ""
    unitRaw: str = ""
    referenceRangeRaw: str = ""
    confidence: float = Field(default=0.8, ge=0.0, le=1.0)
    lineText: str = ""


class ExtractionResponse(BaseModel):
    extractionMethod: str  # "pymupdf" | "tesseract_ocr" | "hybrid"
    pageCount: int = 1
    detectedDate: Optional[str] = None
    detectedLab: Optional[str] = None
    items: List[ExtractedTestItem] = Field(default_factory=list)
    warnings: List[str] = Field(default_factory=list)
    overallConfidence: float = Field(default=0.0, ge=0.0, le=1.0)
    rawTextPreview: str = ""
