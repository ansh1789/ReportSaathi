import axiosClient from "./axiosClient.js";

export async function compareTwoReportsApi(reportA, reportB) {
  const { data } = await axiosClient.get("/compare/reports", {
    params: { reportA, reportB },
  });
  return data;
}

export async function fetchAvailableMetrics() {
  const { data } = await axiosClient.get("/compare/metrics");
  return data;
}

export async function fetchMetricTrends(canonicalKey, unit) {
  const { data } = await axiosClient.get(`/compare/trends/${canonicalKey}`, {
    params: unit ? { unit } : {},
  });
  return data;
}
