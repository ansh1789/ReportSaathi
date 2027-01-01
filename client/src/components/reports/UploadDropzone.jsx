import React, { useRef, useState } from "react";
import { FileUp, FileText, X, AlertCircle } from "lucide-react";
import {
  ACCEPTED_EXTENSIONS,
  ACCEPTED_UPLOAD_TYPES,
  MAX_UPLOAD_SIZE_MB,
} from "../../utils/constants.js";
import { formatFileSize } from "../../utils/formatters.js";

export default function UploadDropzone({ file, onFileSelect, onClear }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [validationError, setValidationError] = useState("");

  function validateAndSelect(candidate) {
    if (!candidate) return;
    setValidationError("");

    const lowerName = candidate.name.toLowerCase();
    const hasValidExt = ACCEPTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    const hasValidMime = ACCEPTED_UPLOAD_TYPES.includes(candidate.type);

    if (!hasValidExt && !hasValidMime) {
      setValidationError(
        `Unsupported file type. Please choose a PDF, PNG, or JPG/JPEG file.`
      );
      return;
    }

    const maxBytes = MAX_UPLOAD_SIZE_MB * 1024 * 1024;
    if (candidate.size > maxBytes) {
      setValidationError(
        `File exceeds the ${MAX_UPLOAD_SIZE_MB} MB limit (${formatFileSize(candidate.size)}).`
      );
      return;
    }

    onFileSelect(candidate);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    validateAndSelect(e.dataTransfer.files?.[0]);
  }

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
        className={`rounded-xl border-2 border-dashed p-8 sm:p-10 text-center cursor-pointer transition ${
          dragging
            ? "border-teal-500 bg-teal-50"
            : "border-slate-300 bg-slate-50/70 hover:border-teal-400 hover:bg-teal-50/40"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_EXTENSIONS.join(",")}
          className="hidden"
          onChange={(e) => validateAndSelect(e.target.files?.[0])}
        />
        <div className="h-12 w-12 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center mx-auto mb-3">
          <FileUp className="h-6 w-6" />
        </div>
        <p className="text-sm font-semibold text-slate-900">
          Drop your synthetic lab report here, or{" "}
          <span className="text-teal-700 underline underline-offset-2">browse</span>
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Supported formats: PDF (digital or scanned), PNG, JPG/JPEG &bull; Max {MAX_UPLOAD_SIZE_MB} MB
        </p>
      </div>

      {validationError && (
        <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
          <span>{validationError}</span>
        </div>
      )}

      {file && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">{file.name}</p>
              <p className="text-xs text-slate-500">{formatFileSize(file.size)}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (inputRef.current) inputRef.current.value = "";
              onClear();
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
            aria-label="Remove selected file"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
