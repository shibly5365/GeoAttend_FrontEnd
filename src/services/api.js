import axios from "axios";

import { AUTH_STORAGE_KEY } from "../context/AuthContext";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
  timeout: 15000
});

api.interceptors.request.use((config) => {
  try {
    const storedAuth = window.localStorage.getItem(AUTH_STORAGE_KEY);
    const parsedAuth = storedAuth ? JSON.parse(storedAuth) : null;

    if (parsedAuth?.token) {
      config.headers.Authorization = `Bearer ${parsedAuth.token}`;
    }
  } catch (_error) {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  }

  return config;
});

export const extractApiError = (error) =>
  error.response?.data?.message || error.message || "Something went wrong.";

export const loginUser = (payload) => api.post("/auth/login", payload);

export const fetchCurrentUser = () => api.get("/auth/me");

export const fetchApiHealth = () => api.get("/health");

export const fetchUserAttendance = (userId) => api.get(`/attendance/user/${userId}`);

export const setTestShopLocation = (payload) =>
  api.post("/attendance/test-shop-location", payload);

export const resetTestShopLocation = () => api.delete("/attendance/test-shop-location");

export const submitAttendance = (endpoint, formData) =>
  api.post(endpoint, formData, {
    headers: {
      "Content-Type": "multipart/form-data"
    }
  });

export default api;
