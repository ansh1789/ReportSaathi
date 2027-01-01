import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  PencilLine,
  Printer,
  Save,
  Trash2,
  X,
} from "lucide-react";
import AppLayout from "../components/layout/AppLayout.jsx";
import ResultsTable from "../components/reports/ResultsTable.jsx";
import ExplanationPanel from "../components/reports/ExplanationPanel.jsx";
import DoctorQuestionsCard from "../components/charts/DoctorQuestionsCard.jsx";
import DemoDataBadge from "../components/common/DemoDataBadge.jsx";
import LoadingState from "../components/common/LoadingState.jsx";
import ErrorState from "../components/common/ErrorState.jsx";
import ConfirmModal from "../components/common/ConfirmModal.jsx";
import {
  confirmReportReview,
  deleteReportById,
  fetchReportById,
  generateReportExplanation,
  updateReportResults,
} from "../api/reportApi.js";
import { useLanguage } from "../context/LanguageContext.jsx";
import { UI_COPY } from "../utils/uiCopy.js";
import { formatDate } from "../utils/formatters.js";

export default function ReportDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { language, isHindi } = useLanguage();
  const t = UI_COPY[language] || UI_COPY.en;
  const hi = isHindi ? "font-hindi" : "";

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editMode, setEditMode] = useState(false);
  const [draftRows, setDraftRows] = useState([]);
  const [savingEdits, setSavingEdits] = useState(false);
  const [editError, setEditError] = useState("");

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchReportById(id);
      setReport(data.report);
      setDraftRows(data.report.results || []);
    } catch (err) {
      setError(err.response?.data?.error || "Could not load this report.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  function startEdit() {
    setDraftRows((report?.results || []).map((r) => ({ ...r })));
    setEditError("");
    setEditMode(true);
  }

  function cancelEdit() {
    setDraftRows(report?.results || []);
    setEditError("");
    setEditMode(false);
  }

  function handleRowChange(index, field, value) {
    setDraftRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  }

  function handleAddRow() {
    setDraftRows((prev) => [
      ...prev,
      {
        rawTestName: "",
        valueRaw: "",
        unitRaw: "",
        referenceRangeRaw: "",
        evaluationStatus: "NEEDS_REVIEW",
      },
    ]);
  }

  function handleRemoveRow(index) {
    setDraftRows((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSaveEdits() {
    setSavingEdits(true);
    setEditError("");
    try {
      const cleaned = draftRows.map((row) => ({
        ...(row._id ? { _id: row._id } : {}),
        rawTestName: row.rawTestName,
        valueRaw: row.valueRaw,
        unitRaw: row.unitRaw,
        referenceRangeRaw: row.referenceRangeRaw,
      }));
      const data = await updateReportResults(id, { results: cleaned });
      setReport(data.report);
      setDraftRows(data.report.results || []);
      setEditMode(false);
    } catch (err) {
      setEditError(err.response?.data?.error || "Could not save manual corrections.");
    } finally {
      setSavingEdits(false);
    }
  }

  async function handleConfirmReview() {
    try {
      const data = await confirmReportReview(id);
      setReport(data.report);
    } catch (err) {
      setEditError(err.response?.data?.error || "Failed to update review status.");
    }
  }

  async function handleExplain(forceRegenerate = false) {
    setAiLoading(true);
    setAiError("");
    try {
      const data = await generateReportExplanation(id, {
        language,
        forceRegenerate,
      });
      setReport((prev) => ({
        ...prev,
        explanationsStale: data.explanationsStale,
        explanations: {
          ...(prev.explanations || {}),
          [language]: data.explanation,
        },
      }));
    } catch (err) {
      setAiError(
        err.response?.data?.error ||
          "Gemini explanation service is currently unavailable. Your report values remain safe."
      );
    } finally {
      setAiLoading(false);
    }
  }

  async function handleDelete() {
    try {
      await deleteReportById(id);
      navigate("/history", { replace: true });
    } catch (err) {
      setConfirmDeleteOpen(false);
      setError(err.response?.data?.error || "Failed to delete report.");
    }
  }

  const activeExplanation = report?.explanations?.[language] || null;

  return (
    <AppLayout title={report?.title || "Report Details"}>
      {loading ? (
        <LoadingState message="Loading laboratory report..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadReport} />
      ) : report ? (
        <div className="space-y-6">
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <Link to="/history" className="btn-secondary py-1.5 px-3 text-xs">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to History
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              {report.isDemoData && <DemoDataBadge label="DEMO DATA" />}
              <button
                type="button"
                onClick={() => window.print()}
                className={`btn-secondary py-1.5 px-3 text-xs ${hi}`}
              >
                <Printer className="h-3.5 w-3.5" /> {t.printSummaryBtn}
              </button>
              {editMode ? (
                <>
                  <button
                    type="button"
                    onClick={cancelEdit}
                    disabled={savingEdits}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    <X className="h-3.5 w-3.5" /> Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEdits}
                    disabled={savingEdits}
                    className="btn-primary py-1.5 px-3 text-xs"
                  >
                    {savingEdits ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    Save &amp; Re-Evaluate
                  </button>
                </>
              ) : (
                <>
                  {report.reviewStatus === "NEEDS_REVIEW" && (
                    <button
                      type="button"
                      onClick={handleConfirmReview}
                      className="btn-secondary py-1.5 px-3 text-xs text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark Reviewed
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={startEdit}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    <PencilLine className="h-3.5 w-3.5" /> Edit Results
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOpen(true)}
                    className="btn-secondary py-1.5 px-3 text-xs text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="card p-5 sm:p-6 grid sm:grid-cols-2 lg:grid-cols-5 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">Lab / Source</p>
              <p className="font-medium text-slate-800 mt-1">
                {report.labName || report.sourceFile?.originalName || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Report Date</p>
              <p className="font-medium text-slate-800 mt-1">
                {formatDate(report.reportDate || report.uploadedAt)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Extraction Method</p>
              <p className="font-medium text-slate-800 mt-1 uppercase text-xs">
                {report.sourceFile?.extractionMethod || "pymupdf"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Review Status</p>
              <p className="font-medium text-slate-800 mt-1 text-xs">
                {report.reviewStatus === "REVIEWED" ? (
                  <span className="text-emerald-700 inline-flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" /> REVIEWED
                  </span>
                ) : (
                  <span className="text-amber-700 inline-flex items-center gap-1">
                    <AlertTriangle className="h-3.5 w-3.5" /> NEEDS REVIEW
                  </span>
                )}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Edits Recorded</p>
              <p className="font-medium text-slate-800 mt-1 text-xs">
                {report.correctionCount || 0}
                {report.lastCorrectedAt ? ` (${formatDate(report.lastCorrectedAt)})` : ""}
              </p>
            </div>
          </div>

          {report.extractionMeta?.warnings?.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-amber-600" /> Extraction Warnings
              </p>
              <ul className="list-disc pl-5 space-y-0.5">
                {report.extractionMeta.warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {editError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              {editError}
            </div>
          )}

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                Extracted Test Results &amp; Deterministic Status
              </h2>
              <span className="text-xs text-slate-500">
                {report.summaryCounts?.low || 0} LOW &bull;{" "}
                {report.summaryCounts?.normal || 0} NORMAL &bull;{" "}
                {report.summaryCounts?.high || 0} HIGH &bull;{" "}
                {report.summaryCounts?.needsReview || 0} NEEDS REVIEW
              </span>
            </div>
            <ResultsTable
              results={editMode ? draftRows : report.results}
              editable={editMode}
              onFieldChange={handleRowChange}
              onAddRow={handleAddRow}
              onRemoveRow={handleRemoveRow}
            />
          </section>

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <ExplanationPanel
                explanation={activeExplanation}
                stale={report.explanationsStale}
                loading={aiLoading}
                error={aiError}
                onGenerate={() => handleExplain(false)}
                onRegenerate={() => handleExplain(true)}
              />
            </div>
            <DoctorQuestionsCard questions={activeExplanation?.doctorQuestions || []} />
          </div>

          <ConfirmModal
            open={confirmDeleteOpen}
            title="Delete this report?"
            message={`"${report.title}" and its cached explanations will be permanently removed from your account.`}
            confirmLabel="Delete Report"
            danger
            onConfirm={handleDelete}
            onClose={() => setConfirmDeleteOpen(false)}
          />
        </div>
      ) : null}
    </AppLayout>
  );
}
