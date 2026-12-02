import axios from "axios";
import type { AxiosError, InternalAxiosRequestConfig } from "axios";
import { useAuthStore } from "../components/store/auth";
import { refreshAccessToken } from "./refresh-promise";

const baseURL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

export const http = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Hàm hỗ trợ lấy hoặc tạo mới guest_id lưu trong localStorage nếu cần
const getOrCreateGuestId = (): string => {
  if (typeof window === "undefined") return "";
  let guestId = localStorage.getItem("guest_id");
  if (!guestId) {
    guestId = `guest_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
    localStorage.setItem("guest_id", guestId);
  }
  return guestId;
};

// 1. Request Interceptor: Tự động đính kèm Access Token vào Authorization Header
http.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const accessToken =
      useAuthStore.getState().accessToken ||
      (typeof window !== "undefined"
        ? localStorage.getItem("accessToken") || localStorage.getItem("admin_token")
        : null);

    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    } else {
      config.headers["x-guest-id"] = getOrCreateGuestId();
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// 2. Response Interceptor: Bắt lỗi 401 Unauthorized, tự động Refresh Token và thử lại request
http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<any>) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    // Không thử refresh nếu không phải lỗi 401 hoặc là request auth đặc biệt
    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      originalRequest.url?.includes("/auth/refresh") ||
      originalRequest.url?.includes("/auth/login")
    ) {
      // Chuẩn hóa message lỗi từ Backend
      const errorMsg =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "Đã có lỗi xảy ra khi kết nối máy chủ";
      return Promise.reject(new Error(errorMsg));
    }

    originalRequest._retry = true;

    try {
      // Gọi refresh token
      const newAccessToken = await refreshAccessToken();
      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
      return http(originalRequest);
    } catch (refreshError) {
      // Refresh thất bại => Xoá auth và chuyển hướng
      useAuthStore.getState().clearAuth();
      if (typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
        window.location.href = "/login";
      }
      return Promise.reject(refreshError);
    }
  }
);
