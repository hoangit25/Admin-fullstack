import { http } from "./axios";
import type { AxiosRequestConfig } from "axios";

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data: T;
  meta?: any;
}

export const api = {
  get: async <T = any>(
    endpoint: string,
    params?: Record<string, any>,
    config?: AxiosRequestConfig
  ): Promise<ApiResponse<T>> => {
    const res = await http.get<ApiResponse<T>>(endpoint, {
      ...config,
      params,
    });
    return res.data;
  },

  post: async <T = any>(
    endpoint: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<ApiResponse<T>> => {
    const res = await http.post<ApiResponse<T>>(endpoint, data, config);
    return res.data;
  },

  put: async <T = any>(
    endpoint: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<ApiResponse<T>> => {
    const res = await http.put<ApiResponse<T>>(endpoint, data, config);
    return res.data;
  },

  patch: async <T = any>(
    endpoint: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<ApiResponse<T>> => {
    const res = await http.patch<ApiResponse<T>>(endpoint, data, config);
    return res.data;
  },

  delete: async <T = any>(
    endpoint: string,
    config?: AxiosRequestConfig
  ): Promise<ApiResponse<T>> => {
    const res = await http.delete<ApiResponse<T>>(endpoint, config);
    return res.data;
  },
};
