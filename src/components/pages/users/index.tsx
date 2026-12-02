import { useState } from "react";
import type { ElementType } from "react";
import {
  User as UserIcon,
  UserCheck,
  UserX,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Plus,
  Search,
  Filter,
  Download,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Lock,
  Unlock,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  KeyRound,
} from "lucide-react";
import type { User, Role } from "../../../types/user.type";
import {
  useUsersQuery,
  useUserStatsQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
} from "../../../hooks/useUsers";
import { useRolesQuery } from "../../../hooks/useRoles";

// ==================== STAT CARD ====================

interface StatCardProps {
  icon: ElementType;
  color: string;
  label: string;
  value: number | string;
  description: string;
}

function StatCard({ icon: Icon, color, label, value, description }: StatCardProps) {
  return (
    <div className="flex min-w-0 items-center gap-3 sm:gap-4 rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5 lg:p-6">
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full sm:h-12 sm:w-12 ${color}`}>
        <Icon size={21} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-gray-500 sm:text-sm">{label}</p>
        <p className="mt-1 text-xl font-bold text-gray-900 sm:text-2xl">{value}</p>
        <p className="mt-0.5 text-[11px] text-gray-400 sm:text-xs">{description}</p>
      </div>
    </div>
  );
}

// ==================== USER AVATAR ====================

function UserAvatar({ name }: { name: string }) {
  const initials = (name || "U")
    .split(" ")
    .map((word) => word[0])
    .slice(-2)
    .join("")
    .toUpperCase();

  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
      {initials}
    </div>
  );
}

// ==================== ROLE BADGE ====================

function RoleBadge({ roles }: { roles?: Role[] }) {
  if (!roles || roles.length === 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
        Khách hàng
      </span>
    );
  }

  const primaryRole = roles[0];
  const slug = (primaryRole.slug || "").toLowerCase();

  if (slug === "super-admin") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-700 border border-purple-200">
        <ShieldAlert size={12} />
        {primaryRole.name || "Super Admin"}
      </span>
    );
  }

  if (slug === "admin") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 border border-indigo-200">
        <ShieldCheck size={12} />
        {primaryRole.name || "Quản trị viên"}
      </span>
    );
  }

  if (slug === "staff") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 border border-blue-200">
        <Shield size={12} />
        {primaryRole.name || "Nhân viên"}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
      {primaryRole.name || "Khách hàng"}
    </span>
  );
}

// ==================== STATUS BADGE ====================

function StatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
        isActive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${isActive ? "bg-emerald-500" : "bg-red-500"}`} />
      {isActive ? "Hoạt động" : "Vô hiệu hóa"}
    </span>
  );
}

// ==================== MAIN COMPONENT ====================

export default function Users() {
  const [page, setPage] = useState(1);
  const [limit] = useState(10);

  // Filters
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showFilter, setShowFilter] = useState(false);

  // Modals
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [creatingUser, setCreatingUser] = useState(false);
  const [deletingUser, setDeletingUser] = useState<User | null>(null);

  // Form states for Create User
  const [newFullName, setNewFullName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newRoleId, setNewRoleId] = useState("");
  const [newIsActive, setNewIsActive] = useState(true);

  // Form states for Edit User & Assign Roles
  const [editFullName, setEditFullName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editRoleId, setEditRoleId] = useState("");
  const [editIsActive, setEditIsActive] = useState(true);
  const [editPassword, setEditPassword] = useState("");

  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  // ==================== TANSTACK QUERY HOOKS ====================

  // 1. Query danh sách users (có cache & tự động refetch khi mutation hoàn tất)
  const {
    data: usersData,
    isLoading: loading,
    isFetching,
  } = useUsersQuery({
    page,
    limit,
    search: search.trim() || undefined,
    role: roleFilter || undefined,
    status: statusFilter || undefined,
  });

  const users = usersData?.users || [];
  const pagination = usersData?.meta || {
    totalItems: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  };

  // 2. Query thống kê số liệu người dùng
  const { data: statsData } = useUserStatsQuery();
  const stats = statsData || {
    totalUsers: 0,
    activeUsers: 0,
    inactiveUsers: 0,
  };

  // 3. Query danh sách các roles hệ thống
  const { data: roles = [] } = useRolesQuery();

  // 4. Mutations
  const createMutation = useCreateUserMutation();
  const updateMutation = useUpdateUserMutation();
  const deleteMutation = useDeleteUserMutation();

  const actionLoading =
    createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  // ==================== HANDLERS ====================

  const handleOpenEdit = (user: User) => {
    setEditingUser(user);
    setEditFullName(user.fullName);
    setEditPhone(user.phone || "");
    setEditRoleId(user.roles && user.roles.length > 0 ? user.roles[0]._id : "");
    setEditIsActive(user.isActive);
    setEditPassword("");
  };

  const handleSaveEdit = async () => {
    if (!editingUser) return;
    try {
      const payload: any = {
        fullName: editFullName,
        phone: editPhone,
        isActive: editIsActive,
        roleIds: editRoleId ? [editRoleId] : [],
      };
      if (editPassword.trim()) {
        payload.password = editPassword.trim();
      }

      await updateMutation.mutateAsync({ id: editingUser._id, data: payload });
      showToast("Cập nhật quyền và thông tin người dùng thành công!");
      setEditingUser(null);
    } catch (err: any) {
      showToast(err.message || "Cập nhật thất bại", "error");
    }
  };

  const handleSaveCreate = async () => {
    if (!newFullName.trim() || !newEmail.trim() || !newPassword.trim()) {
      showToast("Vui lòng điền đầy đủ Tên, Email và Mật khẩu", "error");
      return;
    }
    try {
      const payload = {
        fullName: newFullName.trim(),
        email: newEmail.trim(),
        password: newPassword,
        phone: newPhone.trim(),
        roles: newRoleId ? [newRoleId] : [],
        isActive: newIsActive,
      };

      await createMutation.mutateAsync(payload);
      showToast("Tạo người dùng và cấp quyền thành công!");
      setCreatingUser(false);
      // Reset form
      setNewFullName("");
      setNewEmail("");
      setNewPassword("");
      setNewPhone("");
      setNewRoleId("");
      setNewIsActive(true);
    } catch (err: any) {
      showToast(err.message || "Tạo người dùng thất bại", "error");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingUser) return;
    try {
      await deleteMutation.mutateAsync(deletingUser._id);
      showToast(`Đã xóa người dùng ${deletingUser.fullName}!`);
      setDeletingUser(null);
    } catch (err: any) {
      showToast(err.message || "Xóa người dùng thất bại", "error");
    }
  };

  const handleQuickToggleActive = async (user: User) => {
    try {
      const nextStatus = !user.isActive;
      await updateMutation.mutateAsync({
        id: user._id,
        data: { isActive: nextStatus },
      });
      showToast(
        nextStatus
          ? `Đã kích hoạt tài khoản ${user.fullName}`
          : `Đã vô hiệu hóa tài khoản ${user.fullName}`
      );
    } catch (err: any) {
      showToast(err.message || "Thao tác thất bại", "error");
    }
  };

  const handleExportCSV = () => {
    if (users.length === 0) {
      showToast("Không có dữ liệu để xuất", "error");
      return;
    }
    const headers = ["ID", "Họ tên", "Email", "Số điện thoại", "Vai trò", "Trạng thái", "Ngày tạo"];
    const rows = users.map((u) => [
      u._id,
      u.fullName,
      u.email,
      u.phone || "",
      u.roles?.map((r) => r.name).join(", ") || "Khách hàng",
      u.isActive ? "Hoạt động" : "Vô hiệu hóa",
      u.createdAt ? new Date(u.createdAt).toLocaleDateString("vi-VN") : "",
    ]);

    const csvContent =
      "\uFEFF" +
      [headers.join(","), ...rows.map((row) => row.map((cell) => `"${cell}"`).join(","))].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `users_${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("Xuất file CSV thành công!");
  };

  return (
    <div className="w-full min-w-0">
      <div className="mx-auto w-full min-w-0 max-w-[1600px]">
        {/* TOAST NOTIFICATION */}
        {toast && (
          <div
            className={`fixed top-5 right-5 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium shadow-xl border animate-slide-up ${
              toast.type === "success"
                ? "bg-emerald-900/95 text-emerald-100 border-emerald-700"
                : "bg-red-900/95 text-red-100 border-red-700"
            }`}
          >
            {toast.type === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            <span>{toast.message}</span>
          </div>
        )}

        {/* HEADER */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">Quản lý người dùng & Phân quyền</h1>
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                Admin Panel
              </span>
              {isFetching && !loading && (
                <span className="flex items-center gap-1 text-[11px] font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md animate-pulse">
                  <Loader2 size={12} className="animate-spin" /> Đang đồng bộ...
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-gray-500 sm:text-sm">
              Phân quyền cho người dùng, cấp vai trò Quản trị viên, Nhân viên và quản lý toàn bộ hệ thống
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCreatingUser(true)}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 shadow-sm shadow-blue-200"
            >
              <Plus size={17} />
              Thêm người dùng
            </button>

            <button
              type="button"
              onClick={() => setShowFilter(!showFilter)}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-2.5 text-sm transition ${
                showFilter
                  ? "border-blue-300 bg-blue-50 text-blue-600 font-medium"
                  : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
              }`}
            >
              <Filter size={16} />
              <span>Bộ lọc</span>
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-600 transition hover:bg-gray-50"
            >
              <Download size={16} />
              <span>Xuất CSV</span>
            </button>
          </div>
        </div>

        {/* STATISTICS */}
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4 lg:gap-5">
          <StatCard
            icon={UserIcon}
            color="bg-blue-50 text-blue-600"
            label="Tổng người dùng"
            value={stats.totalUsers}
            description="Tài khoản trong hệ thống"
          />
          <StatCard
            icon={UserCheck}
            color="bg-emerald-50 text-emerald-600"
            label="Đang hoạt động"
            value={stats.activeUsers}
            description="Được phép đăng nhập & thao tác"
          />
          <StatCard
            icon={UserX}
            color="bg-red-50 text-red-600"
            label="Bị vô hiệu hóa"
            value={stats.inactiveUsers}
            description="Tài khoản bị khóa quyền"
          />
        </div>

        {/* SEARCH & FILTER BAR */}
        <div className="mb-4 rounded-xl border border-gray-100 bg-white p-3.5 shadow-sm">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Tìm theo tên, email, số điện thoại..."
                className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-10 pr-4 text-xs sm:text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* Quick Filters */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {/* Role Filter */}
              <select
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs sm:text-sm text-gray-700 outline-none focus:border-blue-500"
              >
                <option value="">Tất cả vai trò</option>
                {roles.map((r) => (
                  <option key={r._id} value={r.slug}>
                    {r.name}
                  </option>
                ))}
              </select>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs sm:text-sm text-gray-700 outline-none focus:border-blue-500"
              >
                <option value="">Tất cả trạng thái</option>
                <option value="true">Hoạt động</option>
                <option value="false">Vô hiệu hóa</option>
              </select>

              {(search || roleFilter || statusFilter) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setRoleFilter("");
                    setStatusFilter("");
                    setPage(1);
                  }}
                  className="text-xs font-semibold text-red-500 hover:underline px-2"
                >
                  Xóa lọc
                </button>
              )}
            </div>
          </div>
        </div>

        {/* USERS TABLE */}
        <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
          {loading ? (
            <div className="p-8 space-y-4 animate-pulse">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-gray-200" />
                    <div className="space-y-1.5">
                      <div className="h-4 w-36 bg-gray-200 rounded" />
                      <div className="h-3 w-48 bg-gray-100 rounded" />
                    </div>
                  </div>
                  <div className="h-6 w-24 bg-gray-200 rounded-md" />
                  <div className="h-6 w-20 bg-gray-200 rounded-full" />
                  <div className="h-8 w-20 bg-gray-100 rounded-lg" />
                </div>
              ))}
            </div>
          ) : users.length === 0 ? (
            <div className="py-16 text-center text-gray-400">
              <UserX size={44} className="mx-auto mb-3 text-gray-300" />
              <p className="font-semibold text-gray-700">Không tìm thấy người dùng nào</p>
              <p className="mt-1 text-xs text-gray-400">Thử thay đổi từ khóa hoặc bộ lọc</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/70 text-xs font-semibold uppercase text-gray-600">
                    <th className="px-5 py-3.5">Người dùng</th>
                    <th className="px-5 py-3.5">Vai trò & Quyền hạn</th>
                    <th className="px-5 py-3.5">Trạng thái</th>
                    <th className="px-5 py-3.5">Số điện thoại</th>
                    <th className="px-5 py-3.5">Ngày tham gia</th>
                    <th className="px-5 py-3.5 text-right">Thao tác Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {users.map((user) => (
                    <tr key={user._id} className="transition-colors hover:bg-gray-50/60">
                      {/* Name & Email */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <UserAvatar name={user.fullName} />
                          <div className="min-w-0">
                            <p className="font-semibold text-gray-900">{user.fullName}</p>
                            <p className="text-xs text-gray-500">{user.email}</p>
                          </div>
                        </div>
                      </td>

                      {/* Roles */}
                      <td className="px-5 py-3.5">
                        <RoleBadge roles={user.roles} />
                      </td>

                      {/* Status */}
                      <td className="px-5 py-3.5">
                        <StatusBadge isActive={user.isActive} />
                      </td>

                      {/* Phone */}
                      <td className="px-5 py-3.5 text-gray-600">{user.phone || "—"}</td>

                      {/* Created date */}
                      <td className="px-5 py-3.5 text-xs text-gray-500">
                        {user.createdAt
                          ? new Date(user.createdAt).toLocaleDateString("vi-VN", {
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                            })
                          : "—"}
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Sửa & Cấp quyền */}
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(user)}
                            title="Chỉnh sửa & Cấp quyền"
                            className="flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50/50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                          >
                            <KeyRound size={13} />
                            <span>Cấp quyền</span>
                          </button>

                          {/* Khóa / Mở khóa nhanh */}
                          <button
                            type="button"
                            onClick={() => handleQuickToggleActive(user)}
                            title={user.isActive ? "Vô hiệu hóa tài khoản" : "Mở khóa tài khoản"}
                            className={`rounded-lg p-1.5 transition ${
                              user.isActive
                                ? "text-gray-400 hover:bg-amber-50 hover:text-amber-600"
                                : "text-emerald-500 hover:bg-emerald-50"
                            }`}
                          >
                            {user.isActive ? <Lock size={15} /> : <Unlock size={15} />}
                          </button>

                          {/* Xóa */}
                          <button
                            type="button"
                            onClick={() => setDeletingUser(user)}
                            title="Xóa người dùng"
                            className="rounded-lg p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* PAGINATION FOOTER */}
          {!loading && users.length > 0 && (
            <div className="flex flex-col gap-3 border-t border-gray-100 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-gray-500">
                Hiển thị <span className="font-semibold text-gray-800">{users.length}</span> /{" "}
                <span className="font-semibold text-gray-800">{pagination.totalItems}</span> người dùng (Trang{" "}
                {pagination.page} / {pagination.totalPages})
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition hover:bg-gray-50 disabled:opacity-40"
                >
                  <ChevronLeft size={16} />
                </button>

                <span className="px-2 text-xs font-semibold text-gray-700">
                  {pagination.page} / {pagination.totalPages}
                </span>

                <button
                  type="button"
                  disabled={!pagination.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition hover:bg-gray-50 disabled:opacity-40"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* MODAL: CHỈNH SỬA & CẤP QUYỀN (EDIT & GRANT ROLES) */}
        {editingUser && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
            onClick={() => setEditingUser(null)}
          >
            <div
              className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl sm:p-6 animate-scale-up"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
                    <KeyRound size={20} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-gray-900 sm:text-lg">
                      Phân quyền & Sửa tài khoản
                    </h2>
                    <p className="text-xs text-gray-400">ID: {editingUser._id}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
                {/* Họ tên */}
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700 uppercase">
                    Họ và tên
                  </label>
                  <input
                    type="text"
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* Email (Readonly) */}
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700 uppercase">
                    Email đăng nhập
                  </label>
                  <input
                    type="email"
                    disabled
                    value={editingUser.email}
                    className="w-full rounded-lg border border-gray-100 bg-gray-50 px-3.5 py-2 text-sm text-gray-500 cursor-not-allowed"
                  />
                </div>

                {/* Số điện thoại */}
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700 uppercase">
                    Số điện thoại
                  </label>
                  <input
                    type="text"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="VD: 0912345678"
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* PHÂN VAI TRÒ & CẤP QUYỀN (ROLE GRANTING) */}
                <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <label className="text-xs font-bold text-blue-900 uppercase flex items-center gap-1.5">
                      <Shield size={14} className="text-blue-600" />
                      Cấp vai trò & Quyền truy cập
                    </label>
                    <span className="text-[11px] text-blue-600 font-medium">Bắt buộc</span>
                  </div>

                  <select
                    value={editRoleId}
                    onChange={(e) => setEditRoleId(e.target.value)}
                    className="w-full rounded-lg border border-blue-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-gray-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                  >
                    <option value="">-- Chọn vai trò cấp quyền --</option>
                    {roles.map((r) => (
                      <option key={r._id} value={r._id}>
                        {r.name} ({r.slug})
                      </option>
                    ))}
                  </select>

                  {/* Quyền hạn giải thích theo vai trò */}
                  <div className="mt-2.5 space-y-1 text-xs text-blue-800">
                    {roles.find((r) => r._id === editRoleId)?.slug === "super-admin" && (
                      <p className="font-medium text-purple-700 bg-purple-50 p-2 rounded-lg border border-purple-200">
                        ⭐ <strong>Quản trị viên cấp cao:</strong> Toàn quyền hệ thống (Tạo, Sửa, Xóa, Cấp quyền, Quản trị Database).
                      </p>
                    )}
                    {roles.find((r) => r._id === editRoleId)?.slug === "admin" && (
                      <p className="font-medium text-indigo-700 bg-indigo-50 p-2 rounded-lg border border-indigo-200">
                        🛡️ <strong>Quản trị viên:</strong> Toàn quyền quản lý Người dùng, Sản phẩm, Đơn hàng và Danh mục.
                      </p>
                    )}
                    {roles.find((r) => r._id === editRoleId)?.slug === "staff" && (
                      <p className="font-medium text-blue-700 bg-blue-50 p-2 rounded-lg border border-blue-200">
                        👔 <strong>Nhân viên:</strong> Quyền xử lý đơn hàng và chỉnh sửa danh sách sản phẩm.
                      </p>
                    )}
                    {roles.find((r) => r._id === editRoleId)?.slug === "user" && (
                      <p className="text-gray-600 bg-white p-2 rounded-lg border border-gray-200">
                        👤 <strong>Khách hàng:</strong> Mua sắm, thanh toán và quản lý đơn hàng của chính mình.
                      </p>
                    )}
                  </div>
                </div>

                {/* Trạng thái tài khoản */}
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700 uppercase">
                    Trạng thái hoạt động
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setEditIsActive(true)}
                      className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold border transition ${
                        editIsActive
                          ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                          : "border-gray-200 text-gray-500 hover:bg-gray-50"
                      }`}
                    >
                      <UserCheck size={16} />
                      Hoạt động
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditIsActive(false)}
                      className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold border transition ${
                        !editIsActive
                          ? "border-red-500 bg-red-50 text-red-600"
                          : "border-gray-200 text-gray-500 hover:bg-gray-50"
                      }`}
                    >
                      <UserX size={16} />
                      Vô hiệu hóa
                    </button>
                  </div>
                </div>

                {/* Đặt lại mật khẩu mới (Tùy chọn) */}
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700 uppercase">
                    Mật khẩu mới (Bỏ trống nếu không đổi)
                  </label>
                  <input
                    type="password"
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    placeholder="Nhập mật khẩu mới nếu muốn reset..."
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-5 flex items-center justify-end gap-2 border-t border-gray-100 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={handleSaveEdit}
                  className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
                >
                  {actionLoading && <Loader2 size={16} className="animate-spin" />}
                  Lưu & Cấp quyền
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL: THÊM NGƯỜI DÙNG MỚI (CREATE USER) */}
        {creatingUser && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
            onClick={() => setCreatingUser(false)}
          >
            <div
              className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl sm:p-6 animate-scale-up"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
                    <Plus size={20} />
                  </div>
                  <h2 className="text-base font-bold text-gray-900 sm:text-lg">
                    Thêm người dùng & Cấp quyền
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setCreatingUser(false)}
                  className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-3.5 max-h-[70vh] overflow-y-auto pr-1">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700 uppercase">
                    Họ và tên *
                  </label>
                  <input
                    type="text"
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    placeholder="VD: Nguyễn Văn A"
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700 uppercase">
                    Email đăng nhập *
                  </label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="VD: user@example.com"
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700 uppercase">
                    Mật khẩu khởi tạo *
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự..."
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700 uppercase">
                    Số điện thoại
                  </label>
                  <input
                    type="text"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="VD: 0912345678"
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                {/* Vai trò */}
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700 uppercase">
                    Vai trò khởi tạo
                  </label>
                  <select
                    value={newRoleId}
                    onChange={(e) => setNewRoleId(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-800 outline-none focus:border-blue-500"
                  >
                    <option value="">-- Mặc định (Khách hàng) --</option>
                    {roles.map((r) => (
                      <option key={r._id} value={r._id}>
                        {r.name} ({r.slug})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2 border-t border-gray-100 pt-3">
                <button
                  type="button"
                  onClick={() => setCreatingUser(false)}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={handleSaveCreate}
                  className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                >
                  {actionLoading && <Loader2 size={16} className="animate-spin" />}
                  Tạo người dùng
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL: XÁC NHẬN XÓA (CONFIRM DELETE) */}
        {deletingUser && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
            onClick={() => setDeletingUser(null)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl animate-scale-up"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                <Trash2 size={24} />
              </div>

              <h3 className="text-center text-base font-bold text-gray-900">
                Xác nhận xóa tài khoản?
              </h3>

              <p className="mt-1 text-center text-xs text-gray-500">
                Bạn có chắc chắn muốn xóa người dùng{" "}
                <span className="font-semibold text-gray-800">{deletingUser.fullName}</span> (
                {deletingUser.email}) không? Dữ liệu sẽ được lưu trữ an toàn (soft delete).
              </p>

              <div className="mt-5 flex gap-2">
                <button
                  type="button"
                  onClick={() => setDeletingUser(null)}
                  className="flex-1 rounded-lg border border-gray-200 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={handleConfirmDelete}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-red-600 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {actionLoading && <Loader2 size={15} className="animate-spin" />}
                  Xóa tài khoản
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
