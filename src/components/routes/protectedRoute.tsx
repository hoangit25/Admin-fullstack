// src/components/routes/protectedRoute.tsx
import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import {
  useAuthStore,
  checkIsAdmin,
  readIsLogin,
  readStoredUser,
} from "../store/auth";
import { refreshAccessToken } from "../../utils/refresh-promise";

export default function ProtectedRoute() {
  const storeAccessToken = useAuthStore((state) => state.accessToken);
  const storeUser = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const location = useLocation();

  // Không lưu accessToken ở localStorage: dựa vào store hoặc cờ is_login khi F5
  const isLoggedIn = Boolean(storeAccessToken) || readIsLogin();
  const user = storeUser || (isLoggedIn ? readStoredUser() : null);
  const hasAccess = checkIsAdmin(user);
  const needsRefresh = isLoggedIn && hasAccess && !storeAccessToken;

  const [isRefreshing, setIsRefreshing] = useState<boolean>(needsRefresh);

  useEffect(() => {
    if (!storeUser && user) {
      setUser(user);
    }
  }, [storeUser, user, setUser]);

  // Khi F5 reload trang: chờ khôi phục accessToken vào Zustand xong mới render <Outlet />
  // Tránh việc các trang con gọi API khi accessToken còn null gây lỗi 401/403 hàng loạt
  useEffect(() => {
    if (!needsRefresh) {
      setIsRefreshing(false);
      return;
    }

    let cancelled = false;
    setIsRefreshing(true);

    refreshAccessToken()
      .catch(() => {
        if (!cancelled) {
          clearAuth();
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsRefreshing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [needsRefresh, clearAuth]);

  // 1. Nếu CHƯA đăng nhập hoặc chưa có user => Chặn và chuyển hướng về /login
  if (!isLoggedIn || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 2. Nếu ĐÃ đăng nhập nhưng KHÔNG CÓ quyền admin hoặc super-admin
  if (!hasAccess) {
    // Xoá session không hợp lệ đối với trang Admin
    clearAuth();
    return (
      <Navigate
        to="/login"
        state={{
          from: location,
          errorMessage: "Tài khoản không có quyền Admin để truy cập hệ thống quản trị.",
        }}
        replace
      />
    );
  }

  // 3. Đang khôi phục accessToken sau khi F5 => Chờ xong mới render trang quản trị
  if (isRefreshing || !storeAccessToken) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Đang khôi phục phiên đăng nhập...
      </div>
    );
  }

  // 4. Đã có accessToken hợp lệ và đúng role Admin / Super-Admin => Render các trang quản trị
  return <Outlet />;
}
