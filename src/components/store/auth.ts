import { create } from "zustand";

const USER_STORAGE_KEY = "auth_user";
const LOGIN_FLAG_KEY = "is_login";

export interface AuthUser {
  id?: string;
  _id?: string;
  fullName: string;
  email: string;
  phone?: string;
  avatar?: string;
  roles?: any[];
}

interface AuthState {
  accessToken: string | null;
  user: AuthUser | null;
  adminRoleIds: string[];
  isInitialized: boolean;
  setAccessToken: (token: string) => void;
  setUser: (user: AuthUser) => void;
  setAdminRoleIds: (ids: string[]) => void;
  setInitialized: (val: boolean) => void;
  clearAuth: () => void;
}

const ADMIN_ROLE_SLUGS = new Set(["admin", "super-admin"]);

function isAdminRoleObject(role: any): boolean {
  if (!role || typeof role !== "object") return false;
  const slug = (role.slug || "").toLowerCase().trim();
  const name = (role.name || "").toLowerCase().trim();
  return (
    ADMIN_ROLE_SLUGS.has(slug) ||
    name.includes("admin") ||
    name.includes("quản trị")
  );
}

export function checkIsAdmin(
  user: AuthUser | null,
  adminRoleIds: string[] = []
): boolean {
  if (!user || !user.roles || !Array.isArray(user.roles)) return false;
  return user.roles.some((r: any) => {
    if (!r) return false;
    // Trường hợp 1: role là chuỗi (slug hoặc ObjectId từ danh sách role đã load từ DB)
    if (typeof r === "string") {
      const lower = r.toLowerCase().trim();
      return ADMIN_ROLE_SLUGS.has(lower) || adminRoleIds.includes(r);
    }
    // Trường hợp 2: role là object đã populate ({ slug, name, _id })
    const id = (r._id || r.id || "").toString();
    return isAdminRoleObject(r) || (id ? adminRoleIds.includes(id) : false);
  });
}

export function readStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_STORAGE_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    const email = parsed.email?.trim() ?? "";
    const fullName = parsed.fullName?.trim() || email;
    if (!fullName && !email) return null;
    return {
      id: parsed.id || parsed._id || "",
      _id: parsed._id || parsed.id || "",
      fullName: fullName || "",
      email: email || "",
      phone: parsed.phone || "",
      avatar: parsed.avatar || "",
      roles: parsed.roles || [], // QUAN TRỌNG: Lưu giữ thông tin roles khi F5
    };
  } catch {
    return null;
  }
}

export function readIsLogin(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(LOGIN_FLAG_KEY) === "true";
}

export function persistUser(user: AuthUser) {
  if (typeof window === "undefined") return;
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function persistLoginFlag() {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOGIN_FLAG_KEY, "true");
}

function extractAdminRoleIds(user: AuthUser | null): string[] {
  if (!user || !Array.isArray(user.roles)) return [];
  return user.roles
    .filter((r: any) => isAdminRoleObject(r))
    .map((r: any) => String(r._id || r.id || ""))
    .filter(Boolean);
}

// Đọc trạng thái đăng nhập ban đầu từ localStorage (F5 không mất phiên)
const initialIsLogin = readIsLogin();
const initialUser = readStoredUser();

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  user: initialUser,
  adminRoleIds: extractAdminRoleIds(initialUser),
  isInitialized: initialIsLogin,

  setAccessToken: (token: string) => {
    persistLoginFlag();
    set({ accessToken: token, isInitialized: true });
  },

  setUser: (user: AuthUser) => {
    persistUser(user);
    const extracted = extractAdminRoleIds(user);
    set((state) => ({
      user,
      adminRoleIds: extracted.length > 0 ? extracted : state.adminRoleIds,
    }));
  },

  setAdminRoleIds: (ids: string[]) => {
    set({ adminRoleIds: ids });
  },

  setInitialized: (val: boolean) => {
    set({ isInitialized: val });
  },

  clearAuth: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem(LOGIN_FLAG_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
    }
    set({ accessToken: null, user: null, adminRoleIds: [], isInitialized: false });
  },
}));
