// src/components/routes/guestRoute.tsx
import { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import {
  useAuthStore,
  checkIsAdmin,
  readIsLogin,
  readStoredUser,
} from "../store/auth";

export default function GuestRoute() {
  const storeAccessToken = useAuthStore((state) => state.accessToken);
  const storeUser = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const location = useLocation();

  const isLoggedIn = Boolean(storeAccessToken) || readIsLogin();
  const user = storeUser || (isLoggedIn ? readStoredUser() : null);

  useEffect(() => {
    if (!storeUser && user) {
      setUser(user);
    }
  }, [storeUser, user, setUser]);

  // Nếu ĐÃ đăng nhập (có token hoặc cờ is_login) VÀ có quyền admin => Đá sang /admin
  if (isLoggedIn && checkIsAdmin(user)) {
    const from =
      location.state?.from?.pathname
        ? `${location.state.from.pathname}${location.state.from.search || ""}`
        : typeof location.state?.from === "string"
        ? location.state.from
        : "/admin";

    return <Navigate to={from} replace />;
  }

  // Chưa đăng nhập hoặc tài khoản cũ chưa hợp lệ => Cho phép vào /login
  return <Outlet />;
}
