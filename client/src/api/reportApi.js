import axiosClient from "./axiosClient.js";

export async function fetchDashboardSummary() {
  const { data } = await axiosClient.get("/reports/dashboard-summary");
  return data;
}

export async function resetDemoWorkspace() {
  const { data } = await axiosClient.post("/reports/demo/reset", {}, { timeout: 60000 });
  return data;
}

export async function fetchSyntheticSamples() {
  const { data } = await axiosClient.get("/reports/samples");
  return data;
}

export async function analyzeSyntheticSample(filename) {
  const { data } = await axiosClient.post(
    `/reports/samples/${encodeURIComponent(filename)}/analyze`,
    {},
    { timeout: 60000 }
  );
  return data;
}

export async function fetchReports(params = {}) {
  const { data } = await axiosClient.get("/reports", { params });
  return data;
}

export async function fetchReportById(id) {
  const { data } = await axiosClient.get(`/reports/${id}`);
  return data;
}

export async function uploadReportFile({ file, title, category, reportDate }) {
  const formData = new FormData();
  formData.append("file", file);
  if (title) formData.append("title", title);
  if (category) formData.append("category", category);
  if (reportDate) formData.append("reportDate", reportDate);

  const { data } = await axiosClient.post("/reports/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 60000,
  });
  return data;
}

export async function updateReportResults(id, payload) {
  const { data } = await axiosClient.patch(`/reports/${id}/results`, payload);
  return data;
}

export async function confirmReportReview(id) {
  const { data } = await axiosClient.post(`/reports/${id}/confirm-review`);
  return data;
}

export async function deleteReportById(id) {
  const { data } = await axiosClient.delete(`/reports/${id}`);
  return data;
}

export async function generateReportExplanation(id, { language = "en", forceRegenerate = false }) {
  const { data } = await axiosClient.post(
    `/reports/${id}/explain`,
    { language, forceRegenerate },
    { timeout: 45000 }
  );
  return data;
}
