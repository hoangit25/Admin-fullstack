import { useQuery } from "@tanstack/react-query";
import { roleService } from "../services/role.service";

export const roleQueryKeys = {
  all: ["roles"] as const,
  list: () => [...roleQueryKeys.all, "list"] as const,
  permissions: () => [...roleQueryKeys.all, "permissions"] as const,
};

// 1. Hook lấy danh sách Roles (Quản trị viên, Super Admin, Nhân viên, Khách hàng...)
export function useRolesQuery() {
  return useQuery({
    queryKey: roleQueryKeys.list(),
    queryFn: () => roleService.getRoles(),
    staleTime: 1000 * 60 * 10, // Danh sách Role ít thay đổi, cache 10 phút
  });
}

// 2. Hook lấy danh sách quyền hệ thống (Permissions)
export function usePermissionsQuery() {
  return useQuery({
    queryKey: roleQueryKeys.permissions(),
    queryFn: () => roleService.getPermissions(),
    staleTime: 1000 * 60 * 10,
  });
}
