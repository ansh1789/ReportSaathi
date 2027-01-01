import React, { useEffect, useState } from "react";
import { AlertTriangle, GitCompareArrows, Loader2 } from "lucide-react";
import AppLayout from "../components/layout/AppLayout.jsx";
import ComparisonTable from "../components/charts/ComparisonTable.jsx";
import TrendChart from "../components/charts/TrendChart.jsx";
import LoadingState from "../components/common/LoadingState.jsx";
import ErrorState from "../components/common/ErrorState.jsx";
import { fetchReports } from "../api/reportApi.js";
import {
  compareTwoReportsApi,
  fetchAvailableMetrics,
  fetchMetricTrends,
} from "../api/comparisonApi.js";
import { useLanguage } from "../context/LanguageContext.jsx";
import { UI_COPY } from "../utils/uiCopy.js";
import { formatDate } from "../utils/formatters.js";

export default function ComparePage() {
  const { language, isHindi } = useLanguage();
  const t = UI_COPY[language] || UI_COPY.en;
  const hi = isHindi ? "font-hindi" : "";
  const [reports, setReports] = useState([]);
  const [metrics, setMetrics] = useState([]);
  const [loadingInit, setLoadingInit] = useState(true);
  const [error, setError] = useState("");

  const [reportA, setReportA] = useState("");
  const [reportB, setReportB] = useState("");
  const [comparison, setComparison] = useState(null);
  const [comparing, setComparing] = useState(false);

  const [selectedMetricKey, setSelectedMetricKey] = useState("");
  const [trendData, setTrendData] = useState(null);
  const [trendLoading, setTrendLoading] = useState(false);

  useEffect(() => {
    async function init() {
      setLoadingInit(true);
      setError("");
      try {
        const [repRes, metRes] = await Promise.all([
          fetchReports({ limit: 50 }),
          fetchAvailableMetrics(),
        ]);
        const list = repRes.reports || [];
        setReports(list);
        const mets = metRes.metrics || [];
        setMetrics(mets);

        // Preselect two CBC reports if available for instant demo usability
        const cbcList = list.filter((r) => r.category === "cbc").reverse();
        if (cbcList.length >= 2) {
          setReportA(cbcList[0]._id);
          setReportB(cbcList[1]._id);
        } else if (list.length >= 2) {
          setReportA(list[1]._id);
          setReportB(list[0]._id);
        }

        if (mets.length > 0) {
          setSelectedMetricKey(`${mets[0].canonicalKey}::${mets[0].unit}`);
        }
      } catch (err) {
        setError(err.response?.data?.error || "Could not load comparison data.");
      } finally {
        setLoadingInit(false);
      }
    }
    init();
  }, []);

  useEffect(() => {
    if (!reportA || !reportB || reportA === reportB) {
      setComparison(null);
      return;
    }
    let active = true;
    async function runCompare() {
      setComparing(true);
      setError("");
      try {
        const data = await compareTwoReportsApi(reportA, reportB);
        if (active) setComparison(data);
      } catch (err) {
        if (active) setError(err.response?.data?.error || "Comparison failed.");
      } finally {
        if (active) setComparing(false);
      }
    }
    runCompare();
    return () => {
      active = false;
    };
  }, [reportA, reportB]);

  useEffect(() => {
    if (!selectedMetricKey) {
      setTrendData(null);
      return;
    }
    const [canonicalKey, unit] = selectedMetricKey.split("::");
    let active = true;
    async function loadTrend() {
      setTrendLoading(true);
      try {
        const data = await fetchMetricTrends(canonicalKey, unit);
        if (active) setTrendData(data);
      } catch {
        if (active) setTrendData(null);
      } finally {
        if (active) setTrendLoading(false);
      }
    }
    loadTrend();
    return () => {
      active = false;
    };
  }, [selectedMetricKey]);

  const unmatchedAll = [
    ...(comparison?.unmatchedA || []),
    ...(comparison?.unmatchedB || []),
  ];

  return (
    <AppLayout title={t.compareTitle}>
      {loadingInit ? (
        <LoadingState message="Loading reports and available metrics..." />
      ) : (
        <div className="space-y-6">
          {error && <ErrorState message={error} />}

          <div className="card p-5 sm:p-6 space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="report-a" className={`block text-xs font-medium text-slate-700 mb-1 ${hi}`}>
                  {t.reportALabel}
                </label>
                <select
                  id="report-a"
                  className="input-field"
                  value={reportA}
                  onChange={(e) => setReportA(e.target.value)}
                >
                  <option value="">{t.selectReportA}</option>
                  {reports.map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.title} ({formatDate(r.reportDate || r.uploadedAt)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="report-b" className={`block text-xs font-medium text-slate-700 mb-1 ${hi}`}>
                  {t.reportBLabel}
                </label>
                <select
                  id="report-b"
                  className="input-field"
                  value={reportB}
                  onChange={(e) => setReportB(e.target.value)}
                >
                  <option value="">{t.selectReportB}</option>
                  {reports.map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.title} ({formatDate(r.reportDate || r.uploadedAt)})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
              <span className={hi}>{t.unitSafetyBanner}</span>
            </div>
          </div>

          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <GitCompareArrows className="h-4 w-4 text-teal-600" />
              <h2 className={`text-sm font-semibold text-slate-900 ${hi}`}>{t.sideBySideTitle}</h2>
              {comparing && <Loader2 className="h-4 w-4 animate-spin text-teal-600" />}
            </div>

            <ComparisonTable rows={comparison?.comparable || []} />

            {comparison?.unitMismatch?.length > 0 && (
              <div className="card border-amber-200 bg-amber-50 p-4 space-y-2 text-xs text-amber-950">
                <p className={`font-semibold ${hi}`}>{t.unitMismatchTitle}</p>
                <ul className="list-disc pl-5 space-y-1">
                  {comparison.unitMismatch.map((m, i) => (
                    <li key={i}>
                      <strong>{m.displayTestName}:</strong> {m.previousValue} ({m.previousUnit}) vs{" "}
                      {m.currentValue} ({m.currentUnit}) — {m.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {unmatchedAll.length > 0 && (
              <div className="card p-4 space-y-2 text-xs text-slate-600">
                <p className={`font-semibold text-slate-800 ${hi}`}>{t.unmatchedTitle}</p>
                <ul className="list-disc pl-5 space-y-1">
                  {unmatchedAll.map((u, i) => (
                    <li key={i}>
                      <strong>{u.testName}</strong> (Report {u.report}: {u.valueRaw} {u.unit}) —{" "}
                      {u.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className={`text-sm font-semibold text-slate-900 ${hi}`}>{t.trendTitle}</h2>
              <select
                className="input-field w-64 py-1.5 text-xs"
                value={selectedMetricKey}
                onChange={(e) => setSelectedMetricKey(e.target.value)}
                disabled={metrics.length === 0}
              >
                {metrics.length === 0 ? (
                  <option value="">No metrics yet</option>
                ) : (
                  metrics.map((m) => (
                    <option
                      key={`${m.canonicalKey}::${m.unit}`}
                      value={`${m.canonicalKey}::${m.unit}`}
                    >
                      {m.displayTestName} ({m.unit}) — {m.count} pts
                    </option>
                  ))
                )}
              </select>
            </div>

            {trendLoading ? (
              <LoadingState message="Loading historical values..." />
            ) : (
              <TrendChart
                data={trendData?.points || []}
                metricLabel={trendData?.displayTestName || "Metric"}
                unit={trendData?.unit || ""}
              />
            )}
          </section>
        </div>
      )}
    </AppLayout>
  );
}
