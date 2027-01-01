import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  FileText,
  FlaskConical,
  Image as ImageIcon,
  Loader2,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import AppLayout from "../components/layout/AppLayout.jsx";
import UploadDropzone from "../components/reports/UploadDropzone.jsx";
import DemoDataBadge from "../components/common/DemoDataBadge.jsx";
import {
  analyzeSyntheticSample,
  fetchSyntheticSamples,
  uploadReportFile,
} from "../api/reportApi.js";

import { useLanguage } from "../context/LanguageContext.jsx";
import { UI_COPY } from "../utils/uiCopy.js";

export default function UploadPage() {
  const navigate = useNavigate();
  const { language, isHindi } = useLanguage();
  const t = UI_COPY[language] || UI_COPY.en;
  const hi = isHindi ? "font-hindi" : "";
  const [samples, setSamples] = useState([]);
  const [allowPublicUploads, setAllowPublicUploads] = useState(true);
  const [loadingSamples, setLoadingSamples] = useState(true);
  const [runningSample, setRunningSample] = useState("");

  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("cbc");
  const [reportDate, setReportDate] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadSamples() {
      try {
        const data = await fetchSyntheticSamples();
        if (active) {
          setSamples(data.samples || []);
          setAllowPublicUploads(Boolean(data.allowPublicUploads));
        }
      } catch {
        if (active) setAllowPublicUploads(false);
      } finally {
        if (active) setLoadingSamples(false);
      }
    }
    loadSamples();
    return () => {
      active = false;
    };
  }, []);

  async function handleAnalyzeSample(filename) {
    setError("");
    setRunningSample(filename);
    try {
      const data = await analyzeSyntheticSample(filename);
      navigate(`/reports/${data.report._id}`);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "Could not analyze synthetic sample. Verify FastAPI is running on port 8000."
      );
    } finally {
      setRunningSample("");
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const data = await uploadReportFile({ file, title, category, reportDate });
      navigate(`/reports/${data.report._id}`);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "Upload or document extraction failed. Verify FastAPI is running on port 8000."
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <AppLayout title={t.analyzePageTitle}>
      <div className="max-w-4xl space-y-6">
        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
            <span>{error}</span>
          </div>
        )}

        {/* Always-available Option 1 Safe Synthetic Sample Runner */}
        <section className="card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className={`text-base font-semibold text-slate-900 flex items-center gap-2 ${hi}`}>
                <FlaskConical className="h-4 w-4 text-teal-600" />
                {t.sampleRunnerTitle}
              </h2>
              <p className={`text-xs text-slate-500 mt-0.5 ${hi}`}>
                {t.sampleRunnerDesc}
              </p>
            </div>
            <DemoDataBadge label="PRIVACY SAFE" />
          </div>

          {loadingSamples ? (
            <div className="py-6 flex items-center justify-center text-xs text-slate-500 gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
              Loading synthetic sample catalog...
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {samples.map((sample) => {
                const isImage = sample.mimeType.startsWith("image/");
                const isRunning = runningSample === sample.filename;
                return (
                  <div
                    key={sample.filename}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between gap-3 hover:border-teal-300 transition"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {isImage ? (
                            <ImageIcon className="h-4 w-4 text-indigo-600 shrink-0" />
                          ) : (
                            <FileText className="h-4 w-4 text-teal-600 shrink-0" />
                          )}
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {sample.title}
                          </p>
                        </div>
                      </div>
                      <span className="inline-block rounded bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        {sample.formatLabel}
                      </span>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {sample.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!sample.available || Boolean(runningSample) || uploading}
                      onClick={() => handleAnalyzeSample(sample.filename)}
                      className="btn-primary py-1.5 px-3 text-xs w-full"
                    >
                      {isRunning ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Running Extraction...
                        </>
                      ) : sample.available ? (
                        <span className={hi}>{t.analyzeSampleBtn}</span>
                      ) : (
                        "File Missing on Server"
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Custom Upload — Enabled locally, locked automatically in public production mode */}
        {allowPublicUploads ? (
          <section className="card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Custom Synthetic File Upload (Local Dev Mode)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enabled locally for development. Never upload real patient medical records.
                </p>
              </div>
              <DemoDataBadge label="DEV ONLY" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <UploadDropzone
                file={file}
                onFileSelect={(f) => {
                  setFile(f);
                  setError("");
                }}
                onClear={() => {
                  setFile(null);
                  setError("");
                }}
              />

              <div className="grid sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="report-title" className="block text-xs font-medium text-slate-700 mb-1">
                    Report Title (optional)
                  </label>
                  <input
                    id="report-title"
                    type="text"
                    className="input-field"
                    placeholder="e.g., Synthetic CBC Report"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="report-category" className="block text-xs font-medium text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    id="report-category"
                    className="input-field"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    <option value="cbc">CBC</option>
                    <option value="glucose">Blood Glucose</option>
                    <option value="lipid">Lipid Profile</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div className="max-w-xs">
                <label htmlFor="report-date" className="block text-xs font-medium text-slate-700 mb-1">
                  Report Date (optional — auto-detected if printed)
                </label>
                <input
                  id="report-date"
                  type="date"
                  className="input-field"
                  value={reportDate}
                  onChange={(e) => setReportDate(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                  type="submit"
                  disabled={!file || uploading || Boolean(runningSample)}
                  className="btn-secondary"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Extracting &amp; Evaluating...
                    </>
                  ) : (
                    <>
                      <UploadCloud className="h-4 w-4" /> Upload &amp; Analyze File
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        ) : (
          <section className="card border-teal-200 bg-teal-50/70 p-5 flex items-start gap-3 text-xs text-teal-950">
            <ShieldCheck className="h-5 w-5 text-teal-700 shrink-0 mt-0.5" />
            <div className={`space-y-1 ${hi}`}>
              <p className="font-semibold text-sm">{t.privacyBoxTitle}</p>
              <p className="leading-relaxed">
                {t.privacyBoxDesc}
              </p>
            </div>
          </section>
        )}

        <div className="card p-5 bg-slate-50 border-slate-200 text-xs text-slate-600 space-y-2">
          <p className="font-semibold text-slate-800 flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-teal-600" /> Live Processing Pipeline
          </p>
          <ol className="list-decimal pl-5 space-y-1">
            <li>Express forwards the PDF or image securely to FastAPI (<code>POST /internal/extract</code>).</li>
            <li>FastAPI extracts text via PyMuPDF first, falling back to Tesseract OCR for scans/images.</li>
            <li>Express runs <code>normalizer.js</code> + <code>rangeEvaluator.js</code> and saves to MongoDB Atlas.</li>
          </ol>
        </div>
      </div>
    </AppLayout>
  );
}
