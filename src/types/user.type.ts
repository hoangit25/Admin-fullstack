export interface Permission {
  _id: string;
  name: string;
  code: string;
  module: string;
  description?: string;
  isActive?: boolean;
}

export interface Role {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  permissions?: Permission[];
  isSystem?: boolean;
  isActive?: boolean;
}

export interface User {
  _id: string;
  fullName: string;
  email: string;
  phone?: string;
  avatar?: string;
  roles: Role[];
  isActive: boolean;
  deleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserPaginationMeta {
  totalItems: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface UserStats {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
}
