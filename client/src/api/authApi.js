import axiosClient from "./axiosClient.js";

export async function registerUser(payload) {
  const { data } = await axiosClient.post("/auth/register", payload);
  return data;
}

export async function loginUser(payload) {
  const { data } = await axiosClient.post("/auth/login", payload);
  return data;
}

export async function demoLoginUser() {
  const { data } = await axiosClient.post("/auth/demo-login");
  return data;
}

export async function getCurrentUser() {
  const { data } = await axiosClient.get("/auth/me");
  return data;
}

export async function updateUserPreferences(preferredLanguage) {
  const { data } = await axiosClient.patch("/auth/preferences", { preferredLanguage });
  return data;
}

export async function logoutUser() {
  try {
    await axiosClient.post("/auth/logout");
  } catch {
    // Stateless JWT — ignore network error during sign-out cleanup
  }
}
