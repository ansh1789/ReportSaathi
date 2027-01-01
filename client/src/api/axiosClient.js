import axios from "axios";
import { API_BASE_URL } from "../utils/constants.js";

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("reportsaathi_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function fetchHealthStatus() {
  const { data } = await axiosClient.get("/health", { timeout: 6000 });
  return data;
}

export default axiosClient;
