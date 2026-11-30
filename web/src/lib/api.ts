import axios from "axios";
import { disconnectSocket } from "./socket";

const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";

export const api = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000,
});

api.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("pasahero_token");
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let isRefreshing = false;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const isAuthEndpoint =
      originalRequest?.url?.includes("/auth/login") ||
      originalRequest?.url?.includes("/auth/refresh");

    if (
      error.response?.status === 401 &&
      typeof window !== "undefined" &&
      !originalRequest?._retry &&
      !isAuthEndpoint
    ) {
      const refreshToken = localStorage.getItem("pasahero_refresh_token");
      if (refreshToken && !isRefreshing) {
        originalRequest._retry = true;
        isRefreshing = true;
        try {
          const res = await axios.post(`${baseURL}/auth/refresh`, { refreshToken });
          const { accessToken, refreshToken: nextRefreshToken } = res.data.data;
          localStorage.setItem("pasahero_token", accessToken);
          if (nextRefreshToken) {
            localStorage.setItem("pasahero_refresh_token", nextRefreshToken);
          }
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        } catch {
          // Fall through to logout redirect
        } finally {
          isRefreshing = false;
        }
      }

      localStorage.removeItem("pasahero_token");
      localStorage.removeItem("pasahero_refresh_token");
      localStorage.removeItem("pasahero_user");
      disconnectSocket();
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default api;
