import { api } from "../utils/api";
import type { AuthUser } from "../components/store/auth";

export interface LoginPayload {
  email: string;
  password?: string;
}

export interface LoginResponseData {
  user: AuthUser;
  accessToken: string;
  refreshToken?: string;
  sessionId?: string;
}

export const authService = {
  login: async (payload: LoginPayload): Promise<LoginResponseData> => {
    const res = await api.post<LoginResponseData>("/auth/login", payload);
    return res.data;
  },

  logout: async (): Promise<void> => {
    await api.post("/auth/logout");
  },

  refreshToken: async (): Promise<{ accessToken: string }> => {
    const res = await api.post<{ accessToken: string }>("/auth/refresh");
    return res.data;
  },
};
