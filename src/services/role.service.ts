import { api } from "../utils/api";
import type { Role, Permission } from "../types/user.type";

export const roleService = {
  getRoles: async (): Promise<Role[]> => {
    const res = await api.get<Role[]>("/admin/roles");
    return res.data || [];
  },

  getRoleById: async (id: string): Promise<Role> => {
    const res = await api.get<Role>(`/admin/roles/${id}`);
    return res.data;
  },

  getPermissions: async (): Promise<Permission[]> => {
    const res = await api.get<Permission[]>("/admin/roles/permissions");
    return res.data || [];
  },
};
