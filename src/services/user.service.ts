import { api } from "../utils/api";
import type { User, UserStats, UserPaginationMeta } from "../types/user.type";

export interface GetUsersParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  status?: string;
}

export interface GetUsersResponse {
  users: User[];
  meta: UserPaginationMeta;
}

export interface CreateUserData {
  fullName: string;
  email: string;
  password?: string;
  phone?: string;
  roles?: string[];
  isActive?: boolean;
}

export interface UpdateUserData {
  fullName?: string;
  phone?: string;
  roles?: string[];
  isActive?: boolean;
  password?: string;
}

export const userService = {
  getUsers: async (params?: GetUsersParams): Promise<GetUsersResponse> => {
    const res = await api.get<User[]>("/admin/users", params);
    return {
      users: res.data || [],
      meta: res.meta || {
        totalItems: 0,
        page: 1,
        limit: 10,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  },

  getUserStats: async (): Promise<UserStats> => {
    const res = await api.get<UserStats>("/admin/users/stats");
    return (
      res.data || {
        totalUsers: 0,
        activeUsers: 0,
        inactiveUsers: 0,
      }
    );
  },

  createUser: async (data: CreateUserData): Promise<User> => {
    const res = await api.post<User>("/admin/users", data);
    return res.data;
  },

  updateUser: async (id: string, data: UpdateUserData): Promise<User> => {
    const res = await api.put<User>(`/admin/users/${id}`, data);
    return res.data;
  },

  toggleUserStatus: async (id: string, isActive: boolean): Promise<User> => {
    const res = await api.patch<User>(`/admin/users/${id}/status`, { isActive });
    return res.data;
  },

  deleteUser: async (id: string): Promise<{ success: boolean; message: string }> => {
    const res = await api.delete(`/admin/users/${id}`);
    return {
      success: res.success,
      message: res.message || "Đã xóa người dùng",
    };
  },
};
