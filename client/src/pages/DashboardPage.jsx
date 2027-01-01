import React, { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowDownCircle,
  ArrowRight,
  ArrowUpCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Droplets,
  FileClock,
  FileSearch,
  FileText,
  FlaskConical,
  GitCompareArrows,
  PencilLine,
  RotateCcw,
  Sparkles,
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

const ResultDistributionChart = lazy(() =>
  import("../components/charts/ResultDistributionChart.jsx")
);

function getCategoryVisual(category) {
  if (category === "glucose") {
    return { Icon: Droplets, box: "bg-indigo-50 text-indigo-600 ring-indigo-100" };
  }
  if (category === "cbc") {
    return { Icon: FlaskConical, box: "bg-teal-50 text-teal-600 ring-teal-100" };
  }
  return { Icon: FileText, box: "bg-slate-100 text-slate-600 ring-slate-200" };
}

function percentBadge(part, whole) {
  if (!whole || whole <= 0) return null;
  return `${Math.round((part / whole) * 100)}%`;
}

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
  const totalMarkers =
    totals.totalLow + totals.totalNormal + totals.totalHigh + totals.totalNeedsReview;

  return (
    <AppLayout title={t.dashboardTitle}>
      <div className="space-y-6">
        {/* Hero Welcome Banner */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-teal-700 via-teal-600 to-emerald-600 p-6 sm:p-7 text-white shadow-md">
          <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute right-24 -bottom-16 h-40 w-40 rounded-full bg-emerald-300/20 blur-2xl" />

          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                {user?.isDemo && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 backdrop-blur px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white border border-white/25">
                    <Sparkles className="h-3 w-3" /> Demo Account
                  </span>
                )}
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-medium text-teal-50">
                  {isHindi ? "सिंथेटिक डेटा केवल" : "Synthetic Data Only"}
                </span>
              </div>
              <h2 className={`text-2xl sm:text-3xl font-bold tracking-tight ${hi}`}>
                {t.welcomePrefix}, {user?.name || "Demo User"}
              </h2>
              <p className={`text-sm text-teal-50/90 leading-relaxed ${hi}`}>
                {t.dashboardSubtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                to="/upload"
                className={`inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-teal-800 shadow-sm transition hover:bg-teal-50 ${hi}`}
              >
                <FileSearch className="h-4 w-4" /> {t.analyzeReportBtn}
              </Link>
              <Link
                to="/compare"
                className={`inline-flex items-center justify-center gap-2 rounded-lg bg-white/15 border border-white/25 px-4 py-2.5 text-sm font-medium text-white backdrop-blur transition hover:bg-white/25 ${hi}`}
              >
                <GitCompareArrows className="h-4 w-4" /> {t.navCompare}
              </Link>
              {user?.isDemo && (
                <button
                  type="button"
                  onClick={() => setResetOpen(true)}
                  disabled={resetting}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900/20 border border-white/20 px-3.5 py-2.5 text-xs font-medium text-white transition hover:bg-slate-900/35 disabled:opacity-50 ${hi}`}
                  title={t.resetDemoBtn}
                >
                  <RotateCcw className={`h-3.5 w-3.5 ${resetting ? "animate-spin" : ""}`} />
                  {resetting ? t.resettingDemo : t.resetDemoBtn}
                </button>
              )}
            </div>
          </div>
        </section>

        {loading ? (
          <LoadingState message="Loading dashboard summary..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadSummary} />
        ) : (
          <>
            {/* KPI Stat Cards */}
            <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
              <SummaryStatCard
                label={t.statTotalReports}
                value={totals.totalReports}
                hint={t.statTotalHint}
                badge={totalMarkers ? `${totalMarkers} tests` : null}
                icon={FileText}
                tone="teal"
              />
              <SummaryStatCard
                label={t.statNormal}
                value={totals.totalNormal}
                hint={t.statNormalHint}
                badge={percentBadge(totals.totalNormal, totalMarkers)}
                icon={CheckCircle2}
                tone="emerald"
              />
              <SummaryStatCard
                label={t.statLow}
                value={totals.totalLow}
                hint={t.statLowHint}
                badge={percentBadge(totals.totalLow, totalMarkers)}
                icon={ArrowDownCircle}
                tone="blue"
              />
              <SummaryStatCard
                label={t.statHigh}
                value={totals.totalHigh}
                hint={t.statHighHint}
                badge={percentBadge(totals.totalHigh, totalMarkers)}
                icon={ArrowUpCircle}
                tone="rose"
              />
              <SummaryStatCard
                label={t.statReview}
                value={totals.totalNeedsReview}
                hint={t.statReviewHint}
                badge={percentBadge(totals.totalNeedsReview, totalMarkers)}
                icon={AlertTriangle}
                tone="amber"
              />
            </section>

            {/* Distribution Donut + Quick Actions */}
            <section className="grid lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7">
                <Suspense
                  fallback={
                    <div className="card p-6 h-full flex items-center justify-center">
                      <LoadingState message="Loading chart..." />
                    </div>
                  }
                >
                  <ResultDistributionChart totals={totals} isHindi={isHindi} />
                </Suspense>
              </div>

              <div className="lg:col-span-5 card p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div>
                  <h3 className={`text-sm font-semibold text-slate-900 ${hi}`}>
                    {isHindi ? "त्वरित कार्य" : "Quick Actions"}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {isHindi
                      ? "मुख्य वर्कफ़्लो पर सीधे जाएं"
                      : "Jump straight into core ReportSaathi workflows"}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <QuickActionLink
                    to="/upload"
                    icon={FileSearch}
                    iconClass="bg-teal-50 text-teal-700"
                    title={isHindi ? "सिंथेटिक रिपोर्ट विश्लेषण" : "Analyze a Synthetic Report"}
                    desc={
                      isHindi
                        ? "PyMuPDF और Tesseract OCR पाइपलाइन चलाएं"
                        : "Run real PyMuPDF & Tesseract OCR extraction"
                    }
                    isHindi={isHindi}
                  />
                  <QuickActionLink
                    to="/compare"
                    icon={GitCompareArrows}
                    iconClass="bg-indigo-50 text-indigo-700"
                    title={isHindi ? "रिपोर्ट तुलना और ट्रेंड्स" : "Compare Reports & Trends"}
                    desc={
                      isHindi
                        ? "दो तारीखों के मान व हरा रेफरेंस बैंड देखें"
                        : "View side-by-side deltas & green range bands"
                    }
                    isHindi={isHindi}
                  />
                  <QuickActionLink
                    to="/history"
                    icon={FileClock}
                    iconClass="bg-emerald-50 text-emerald-700"
                    title={isHindi ? "सभी रिपोर्ट व AI व्याख्या" : "Browse Report History"}
                    desc={
                      isHindi
                        ? "रिपोर्ट खोलें, सुधारें और PDF प्रिंट करें"
                        : "Review, edit values, read EN/HI AI notes, print PDF"
                    }
                    isHindi={isHindi}
                  />
                </div>
              </div>
            </section>

            {/* Recent Reports + Activity Timeline */}
            <section className="grid lg:grid-cols-12 gap-5">
              <div className="lg:col-span-8 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className={`text-sm font-semibold text-slate-900 ${hi}`}>
                    {t.recentReports}
                  </h3>
                  <Link
                    to="/history"
                    className={`text-xs font-medium text-teal-700 hover:text-teal-800 inline-flex items-center gap-1 ${hi}`}
                  >
                    {t.viewAll} <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>

                {summary?.recentReports?.length ? (
                  <div className="card divide-y divide-slate-100 overflow-hidden">
                    {summary.recentReports.map((r) => {
                      const { Icon, box } = getCategoryVisual(r.category);
                      return (
                        <Link
                          key={r._id}
                          to={`/reports/${r._id}`}
                          className="group p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/90 transition"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div
                              className={`h-10 w-10 rounded-xl ring-1 flex items-center justify-center shrink-0 ${box}`}
                            >
                              <Icon className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-semibold text-slate-900 truncate group-hover:text-teal-700 transition">
                                  {r.title}
                                </p>
                                {r.isDemoData && <DemoDataBadge label="DEMO" />}
                              </div>
                              <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                                <span>{formatDate(r.reportDate || r.uploadedAt)}</span>
                                <span>&bull;</span>
                                <span className="uppercase font-medium">{r.category}</span>
                                <span>&bull;</span>
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium uppercase text-slate-600">
                                  {r.sourceFile?.extractionMethod || "pymupdf"}
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 text-xs">
                            {r.summaryCounts?.low > 0 && (
                              <span className="rounded-full bg-blue-50 border border-blue-200 text-blue-700 px-2.5 py-0.5 font-semibold">
                                {r.summaryCounts.low} LOW
                              </span>
                            )}
                            {r.summaryCounts?.high > 0 && (
                              <span className="rounded-full bg-rose-50 border border-rose-200 text-rose-700 px-2.5 py-0.5 font-semibold">
                                {r.summaryCounts.high} HIGH
                              </span>
                            )}
                            {r.summaryCounts?.normal > 0 && (
                              <span className="rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 px-2.5 py-0.5 font-semibold">
                                {r.summaryCounts.normal} OK
                              </span>
                            )}
                            <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-teal-600 group-hover:translate-x-0.5 transition" />
                          </div>
                        </Link>
                      );
                    })}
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

              <div className="lg:col-span-4 space-y-3">
                <h3 className={`text-sm font-semibold text-slate-900 ${hi}`}>
                  {t.recentActivity}
                </h3>
                {summary?.recentActivity?.length ? (
                  <div className="card p-5">
                    <ol className="relative border-l border-slate-200 ml-2.5 space-y-5">
                      {summary.recentActivity.map((act, idx) => {
                        const isEdit = act.action === "corrected";
                        return (
                          <li key={`${act.reportId}-${idx}`} className="ml-5">
                            <span
                              className={`absolute -left-2.5 flex h-5 w-5 items-center justify-center rounded-full ring-4 ring-white ${
                                isEdit
                                  ? "bg-indigo-100 text-indigo-600"
                                  : "bg-teal-100 text-teal-600"
                              }`}
                            >
                              {isEdit ? (
                                <PencilLine className="h-2.5 w-2.5" />
                              ) : (
                                <Clock className="h-2.5 w-2.5" />
                              )}
                            </span>
                            <Link
                              to={`/reports/${act.reportId}`}
                              className="group block"
                            >
                              <p className="text-xs font-semibold text-slate-900 truncate group-hover:text-teal-700 transition">
                                {act.title}
                              </p>
                              <p className="text-[11px] text-slate-500 capitalize mt-0.5">
                                {act.action} &bull; {formatDate(act.timestamp)}
                              </p>
                            </Link>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                ) : (
                  <EmptyState
                    icon={Clock}
                    title={t.noActivityYet}
                    description={t.noActivityDesc}
                  />
                )}
              </div>
            </section>
          </>
        )}

        <div
          className={`rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900 ${hi}`}
        >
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

function QuickActionLink({ to, icon: Icon, iconClass, title, desc, isHindi }) {
  return (
    <Link
      to={to}
      className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3 transition hover:border-teal-300 hover:bg-white hover:shadow-sm"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${iconClass}`}
        >
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p
            className={`text-xs font-semibold text-slate-900 truncate group-hover:text-teal-700 ${
              isHindi ? "font-hindi" : ""
            }`}
          >
            {title}
          </p>
          <p className={`text-[11px] text-slate-500 truncate ${isHindi ? "font-hindi" : ""}`}>
            {desc}
          </p>
        </div>
      </div>
      <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-teal-600 shrink-0 transition" />
    </Link>
  );
}
