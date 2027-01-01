import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, FileClock, FileSearch, Search, Trash2 } from "lucide-react";
import AppLayout from "../components/layout/AppLayout.jsx";
import EmptyState from "../components/common/EmptyState.jsx";
import LoadingState from "../components/common/LoadingState.jsx";
import ErrorState from "../components/common/ErrorState.jsx";
import ConfirmModal from "../components/common/ConfirmModal.jsx";
import DemoDataBadge from "../components/common/DemoDataBadge.jsx";
import { deleteReportById, fetchReports } from "../api/reportApi.js";
import { useLanguage } from "../context/LanguageContext.jsx";
import { UI_COPY } from "../utils/uiCopy.js";
import { formatDate } from "../utils/formatters.js";

export default function ReportHistoryPage() {
  const { language, isHindi } = useLanguage();
  const t = UI_COPY[language] || UI_COPY.en;
  const hi = isHindi ? "font-hindi" : "";
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [targetDelete, setTargetDelete] = useState(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (category !== "all") params.category = category;
      const data = await fetchReports(params);
      setReports(data.reports || []);
    } catch (err) {
      setError(err.response?.data?.error || "Could not load report history.");
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  useEffect(() => {
    const timer = setTimeout(loadReports, 200);
    return () => clearTimeout(timer);
  }, [loadReports]);

  async function handleConfirmDelete() {
    if (!targetDelete) return;
    try {
      await deleteReportById(targetDelete._id);
      setTargetDelete(null);
      loadReports();
    } catch (err) {
      setTargetDelete(null);
      setError(err.response?.data?.error || "Could not delete report.");
    }
  }

  return (
    <AppLayout title={t.historyTitle}>
      <div className="space-y-6">
        <div className="card p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              className={`input-field pl-9 ${hi}`}
              placeholder={t.searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className={`input-field sm:w-44 ${hi}`}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="all">{t.allCategories}</option>
            <option value="cbc">CBC</option>
            <option value="glucose">Blood Glucose</option>
            <option value="lipid">Lipid Profile</option>
            <option value="other">Other</option>
          </select>
          <Link to="/upload" className={`btn-primary shrink-0 ${hi}`}>
            <FileSearch className="h-4 w-4" /> {t.analyzeReportBtn}
          </Link>
        </div>

        {loading ? (
          <LoadingState message="Loading your reports..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadReports} />
        ) : reports.length === 0 ? (
          <EmptyState
            icon={FileClock}
            title={t.noHistoryFound}
            description={t.noHistoryDesc}
            action={
              <Link to="/upload" className={`btn-primary text-xs ${hi}`}>
                <FileSearch className="h-3.5 w-3.5" /> {t.analyzeReportBtn}
              </Link>
            }
          />
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className={`bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 ${hi}`}>
                  <tr>
                    <th className="px-4 py-3">{t.colTitle}</th>
                    <th className="px-4 py-3">{t.colCategory}</th>
                    <th className="px-4 py-3">{t.colReportDate}</th>
                    <th className="px-4 py-3">{t.colUploaded}</th>
                    <th className="px-4 py-3">{t.colSummary}</th>
                    <th className="px-4 py-3 text-right">{t.colActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {reports.map((r) => (
                    <tr key={r._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/reports/${r._id}`}
                            className="font-semibold text-slate-900 hover:text-teal-700"
                          >
                            {r.title}
                          </Link>
                          {r.isDemoData && <DemoDataBadge label="DEMO" />}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {r.labName || r.sourceFile?.originalName}
                        </p>
                      </td>
                      <td className="px-4 py-3 uppercase text-xs font-medium text-slate-600">
                        {r.category}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        {formatDate(r.reportDate)}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatDate(r.uploadedAt)}
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        <span className="text-blue-700 font-medium">
                          {r.summaryCounts?.low || 0}L
                        </span>{" "}
                        /{" "}
                        <span className="text-emerald-700 font-medium">
                          {r.summaryCounts?.normal || 0}N
                        </span>{" "}
                        /{" "}
                        <span className="text-rose-700 font-medium">
                          {r.summaryCounts?.high || 0}H
                        </span>
                        {r.summaryCounts?.needsReview > 0 && (
                          <span className="ml-1.5 text-amber-700 font-medium">
                            ({r.summaryCounts.needsReview} review)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/reports/${r._id}`}
                            className={`btn-secondary py-1 px-2.5 text-xs ${hi}`}
                          >
                            <Eye className="h-3.5 w-3.5" /> {t.viewBtn}
                          </Link>
                          <button
                            type="button"
                            onClick={() => setTargetDelete(r)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                            title="Delete report"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <ConfirmModal
          open={Boolean(targetDelete)}
          title="Delete report?"
          message={
            targetDelete
              ? `Permanently delete "${targetDelete.title}"? This action cannot be undone.`
              : ""
          }
          confirmLabel="Delete"
          danger
          onConfirm={handleConfirmDelete}
          onClose={() => setTargetDelete(null)}
        />
      </div>
    </AppLayout>
  );
}
