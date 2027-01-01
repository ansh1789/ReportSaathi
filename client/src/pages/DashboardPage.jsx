import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowDownCircle,
  ArrowRight,
  ArrowUpCircle,
  CheckCircle2,
  Clock,
  FileSearch,
  FileText,
  RotateCcw,
} from "lucide-react";
import AppLayout from "../components/layout/AppLayout.jsx";
import SummaryStatCard from "../components/charts/SummaryStatCard.jsx";
import LoadingState from "../components/common/LoadingState.jsx";
import ErrorState from "../components/common/ErrorState.jsx";
import EmptyState from "../components/common/EmptyState.jsx";
import DemoDataBadge from "../components/common/DemoDataBadge.jsx";
import ConfirmModal from "../components/common/ConfirmModal.jsx";
import { fetchDashboardSummary, resetDemoWorkspace } from "../api/reportApi.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import {
  EDUCATIONAL_DISCLAIMER,
  EDUCATIONAL_DISCLAIMER_HI,
} from "../utils/constants.js";
import { UI_COPY } from "../utils/uiCopy.js";
import { formatDate } from "../utils/formatters.js";

export default function DashboardPage() {
  const { user } = useAuth();
  const { language, isHindi } = useLanguage();
  const t = UI_COPY[language] || UI_COPY.en;
  const hi = isHindi ? "font-hindi" : "";

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchDashboardSummary();
      setSummary(data);
    } catch (err) {
      setError(err.response?.data?.error || "Could not load dashboard summary.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  async function handleResetDemo() {
    setResetting(true);
    setError("");
    try {
      await resetDemoWorkspace();
      setResetOpen(false);
      await loadSummary();
    } catch (err) {
      setResetOpen(false);
      setError(
        err.response?.data?.error ||
          "Could not reset demo data. Make sure FastAPI is running on port 8000."
      );
    } finally {
      setResetting(false);
    }
  }

  const totals = summary?.totals || {
    totalReports: 0,
    totalLow: 0,
    totalNormal: 0,
    totalHigh: 0,
    totalNeedsReview: 0,
  };

  return (
    <AppLayout title={t.dashboardTitle}>
      <div className="space-y-6">
        <div className="card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h2 className={`text-lg font-bold text-slate-900 ${hi}`}>
                {t.welcomePrefix}, {user?.name || "Demo User"}
              </h2>
              {user?.isDemo && <DemoDataBadge label="DEMO ACCOUNT" />}
            </div>
            <p className={`text-sm text-slate-600 max-w-2xl ${hi}`}>{t.dashboardSubtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {user?.isDemo && (
              <button
                type="button"
                onClick={() => setResetOpen(true)}
                disabled={resetting}
                className={`btn-secondary ${hi}`}
              >
                <RotateCcw className={`h-4 w-4 ${resetting ? "animate-spin" : ""}`} />
                {resetting ? t.resettingDemo : t.resetDemoBtn}
              </button>
            )}
            <Link to="/upload" className={`btn-primary ${hi}`}>
              <FileSearch className="h-4 w-4" /> {t.analyzeReportBtn}
            </Link>
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading dashboard summary..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadSummary} />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <SummaryStatCard
                label={t.statTotalReports}
                value={totals.totalReports}
                hint={t.statTotalHint}
                icon={FileText}
                tone="teal"
              />
              <SummaryStatCard
                label={t.statLow}
                value={totals.totalLow}
                hint={t.statLowHint}
                icon={ArrowDownCircle}
                tone="blue"
              />
              <SummaryStatCard
                label={t.statNormal}
                value={totals.totalNormal}
                hint={t.statNormalHint}
                icon={CheckCircle2}
                tone="emerald"
              />
              <SummaryStatCard
                label={t.statHigh}
                value={totals.totalHigh}
                hint={t.statHighHint}
                icon={ArrowUpCircle}
                tone="rose"
              />
              <SummaryStatCard
                label={t.statReview}
                value={totals.totalNeedsReview}
                hint={t.statReviewHint}
                icon={AlertTriangle}
                tone="amber"
              />
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className={`text-sm font-semibold text-slate-900 ${hi}`}>
                    {t.recentReports}
                  </h3>
                  <Link
                    to="/history"
                    className={`text-xs font-medium text-teal-700 hover:underline inline-flex items-center gap-1 ${hi}`}
                  >
                    {t.viewAll} <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>

                {summary?.recentReports?.length ? (
                  <div className="card divide-y divide-slate-100">
                    {summary.recentReports.map((r) => (
                      <Link
                        key={r._id}
                        to={`/reports/${r._id}`}
                        className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50 transition"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {r.title}
                            </p>
                            {r.isDemoData && <DemoDataBadge label="DEMO DATA" />}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {formatDate(r.reportDate || r.uploadedAt)} &bull;{" "}
                            <span className="uppercase">{r.category}</span> &bull;{" "}
                            {r.sourceFile?.extractionMethod || "pymupdf"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          {r.summaryCounts?.low > 0 && (
                            <span className="rounded-full bg-blue-50 text-blue-700 px-2 py-0.5 font-medium">
                              {r.summaryCounts.low} LOW
                            </span>
                          )}
                          {r.summaryCounts?.high > 0 && (
                            <span className="rounded-full bg-rose-50 text-rose-700 px-2 py-0.5 font-medium">
                              {r.summaryCounts.high} HIGH
                            </span>
                          )}
                          {r.summaryCounts?.normal > 0 && (
                            <span className="rounded-full bg-emerald-50 text-emerald-700 px-2 py-0.5 font-medium">
                              {r.summaryCounts.normal} OK
                            </span>
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={Activity}
                    title={t.noReportsYet}
                    description={t.noReportsDesc}
                    action={
                      <Link to="/upload" className={`btn-primary text-xs ${hi}`}>
                        <FileSearch className="h-3.5 w-3.5" /> {t.analyzeFirstBtn}
                      </Link>
                    }
                  />
                )}
              </div>

              <div className="space-y-3">
                <h3 className={`text-sm font-semibold text-slate-900 ${hi}`}>
                  {t.recentActivity}
                </h3>
                {summary?.recentActivity?.length ? (
                  <div className="card divide-y divide-slate-100">
                    {summary.recentActivity.map((act, idx) => (
                      <Link
                        key={`${act.reportId}-${idx}`}
                        to={`/reports/${act.reportId}`}
                        className="p-3.5 flex items-start gap-2.5 hover:bg-slate-50 transition"
                      >
                        <Clock className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-900 truncate">
                            {act.title}
                          </p>
                          <p className="text-[11px] text-slate-500 capitalize">
                            {act.action} &bull; {formatDate(act.timestamp)}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={Clock}
                    title={t.noActivityYet}
                    description={t.noActivityDesc}
                  />
                )}
              </div>
            </div>
          </>
        )}

        <div className={`rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900 ${hi}`}>
          <strong className="font-semibold">
            {isHindi ? "शैक्षणिक अस्वीकरण:" : "Educational Disclaimer:"}
          </strong>{" "}
          {isHindi ? EDUCATIONAL_DISCLAIMER_HI : EDUCATIONAL_DISCLAIMER}
        </div>

        <ConfirmModal
          open={resetOpen}
          title={t.resetDemoTitle}
          message={t.resetDemoMessage}
          confirmLabel={resetting ? t.resettingDemo : t.resetDemoConfirm}
          onConfirm={handleResetDemo}
          onClose={() => !resetting && setResetOpen(false)}
        />
      </div>
    </AppLayout>
  );
}
