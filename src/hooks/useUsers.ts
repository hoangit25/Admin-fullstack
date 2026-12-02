import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { userService } from "../services/user.service";
import type {
  GetUsersParams,
  CreateUserData,
  UpdateUserData,
} from "../services/user.service";

// Query keys tập trung để dễ quản lý cache
export const userQueryKeys = {
  all: ["users"] as const,
  lists: () => [...userQueryKeys.all, "list"] as const,
  list: (params: GetUsersParams) => [...userQueryKeys.lists(), params] as const,
  stats: () => [...userQueryKeys.all, "stats"] as const,
  details: () => [...userQueryKeys.all, "detail"] as const,
  detail: (id: string) => [...userQueryKeys.details(), id] as const,
};

// 1. Hook lấy danh sách người dùng kèm phân trang & bộ lọc
export function useUsersQuery(params: GetUsersParams = {}) {
  return useQuery({
    queryKey: userQueryKeys.list(params),
    queryFn: () => userService.getUsers(params),
    placeholderData: (previousData) => previousData, // Giữ lại dữ liệu cũ khi đổi trang (tránh giật lag)
  });
}

// 2. Hook lấy thống kê tổng quan người dùng
export function useUserStatsQuery() {
  return useQuery({
    queryKey: userQueryKeys.stats(),
    queryFn: () => userService.getUserStats(),
    staleTime: 1000 * 60 * 2, // Thống kê cache 2 phút
  });
}

// 3. Mutation Tạo người dùng mới
export function useCreateUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateUserData) => userService.createUser(data),
    onSuccess: () => {
      // Invalidate toàn bộ cache users và stats để cập nhật giao diện ngay lập tức
      queryClient.invalidateQueries({ queryKey: userQueryKeys.all });
    },
  });
}

// 4. Mutation Cập nhật thông tin & vai trò người dùng
export function useUpdateUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateUserData }) =>
      userService.updateUser(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userQueryKeys.all });
    },
  });
}

// 5. Mutation Bật/tắt trạng thái hoạt động (Khóa / Kích hoạt)
export function useToggleUserStatusMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      userService.toggleUserStatus(id, isActive),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userQueryKeys.all });
    },
  });
}

// 6. Mutation Xóa người dùng
export function useDeleteUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => userService.deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userQueryKeys.all });
    },
  });
}
