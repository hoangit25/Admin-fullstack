
import { useState } from "react"
import { NavLink, useNavigate } from "react-router-dom";
import { http } from "../../utils/axios";
import { useAuthStore } from "../store/auth";

import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  X,
  Store,
  MessageCircle,
  LogOut,
  ChevronUp,
} from "lucide-react";

interface NavbarProps {
  mobileOpen: boolean;
  onClose: () => void;
}

const menuItems = [
  {
    title: "Tổng quan",
    path: "/admin",
    icon: LayoutDashboard,
  },
  {
    title: "Sản phẩm",
    path: "/admin/products",
    icon: Package,
  },
  {
    title: "Đơn hàng",
    path: "/admin/orders",
    icon: ShoppingCart,
  },
  {
    title: "Người dùng",
    path: "/admin/customers",
    icon: Users,
  },
  {
    title: "Support manager",
    path: "/admin/support",
    icon: MessageCircle,
  },
  {
    title: "Chat Inbox",
    path: "/admin/support/chat",
    icon: MessageCircle,
  },
];

export default function Navbar({
  mobileOpen,
  onClose,
}: NavbarProps) {

  const navigate = useNavigate();
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    try {
      const refreshToken = localStorage.getItem("refresh_token");
      await http.post(
        "/auth/logout",
        refreshToken ? { refreshToken } : undefined
      );
    } catch {
      // End local session even if server logout fails.
    } finally {
      clearAuth();
      setIsLoggingOut(false);
      navigate("/login", { replace: true });
    }
  };

  return (
    <>
      {/* Mobile Overlay */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Đóng menu"
          onClick={onClose}
          className="
            fixed
            inset-0
            z-40
            bg-black/50
            backdrop-blur-[2px]
            lg:hidden
          "
        />
      )}

      <aside
        className={`
          fixed
          inset-y-0
          left-0
          z-50
          flex
          h-dvh
          w-[min(280px,85vw)]
          shrink-0
          flex-col
          bg-[#1e293b]
          text-white
          transition-transform
          duration-300
          ease-in-out

          lg:sticky
          lg:top-0
          lg:z-30
          lg:h-screen
          lg:w-64
          lg:translate-x-0
          xl:w-72

          ${mobileOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        {/* Logo */}
        <div
          className="
            flex
            h-16
            shrink-0
            items-center
            justify-between
            border-b
            border-white/10
            px-5
          "
        >
          <div className="flex items-center gap-3">
            <div
              className="
                flex
                h-9
                w-9
                items-center
                justify-center
                rounded-lg
                bg-blue-600
              "
            >
              <Store size={20} />
            </div>

            <span className="text-lg font-bold tracking-wide">
              DASHBOARD
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng menu"
            className="
              rounded-lg
              p-2
              text-slate-300
              transition
              hover:bg-white/10
              lg:hidden
            "
          >
            <X size={21} />
          </button>
        </div>

        {/* Menu */}
        <div className="flex-1 overflow-y-auto px-3 py-5">
          <p
            className="
              mb-3
              px-3
              text-xs
              font-semibold
              uppercase
              tracking-wider
              text-slate-400
            "
          >
            Menu quản lý
          </p>

          <nav className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end
                  onClick={onClose}
                  className={({ isActive }) => `
                    flex
                    items-center
                    gap-3
                    rounded-lg
                    px-3
                    py-3
                    text-sm
                    font-medium
                    transition-all
                    duration-200

                    ${isActive
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-900/20"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                    }
                  `}
                >
                  <Icon size={19} />
                  <span>{item.title}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Footer - Admin Dropdown */}
        <div
          className="
            relative
            shrink-0
            border-t
            border-white/10
            p-4
          "
        >
          <div className="relative group">
            {/* Admin Info */}
            <button
              type="button"
              aria-label="Tài khoản quản trị viên"
              aria-haspopup="true"
              className="
                flex
                w-full
                items-center
                gap-3
                rounded-xl
                p-2
                text-left
                transition-all
                duration-200
                hover:bg-white/10
                focus:outline-none
                focus-visible:ring-2
                focus-visible:ring-blue-400
              "
            >
              <div
                className="
                  flex
                  h-10
                  w-10
                  shrink-0
                  items-center
                  justify-center
                  rounded-full
                  bg-gradient-to-br
                  from-blue-500
                  to-indigo-600
                  text-sm
                  font-bold
                  shadow-md
                "
              >
                AD
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">
                  Administrator
                </p>

                <p className="text-xs text-slate-400">
                  Quản trị viên
                </p>
              </div>

              <ChevronUp
                size={17}
                className="
                  shrink-0
                  text-slate-400
                  transition-transform
                  duration-200
                  group-hover:rotate-180
                "
              />
            </button>

            {/* Dropdown Logout */}
            <div
              className="
    invisible
    pointer-events-none
    absolute
    bottom-full
    left-0
    z-50
    mb-2
    w-full
    translate-y-2
    rounded-xl
    border
    border-slate-700
    bg-slate-800
    p-2
    opacity-0
    shadow-2xl
    shadow-black/30
    transition-all
    duration-200

    group-hover:visible
    group-hover:pointer-events-auto
    group-hover:translate-y-0
    group-hover:opacity-100

    group-focus-within:visible
    group-focus-within:pointer-events-auto
    group-focus-within:translate-y-0
    group-focus-within:opacity-100
  "
            >
              <div className="px-3 py-2">
                <p className="text-xs font-medium text-slate-400">
                  Tài khoản
                </p>
                <p className="truncate text-sm font-semibold text-white">
                  Administrator
                </p>
              </div>

              <div className="my-1 border-t border-white/10" />

              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="
      flex
      w-full
      items-center
      gap-3
      rounded-lg
      px-3
      py-2.5
      text-sm
      font-medium
      text-red-400
      transition-all
      duration-200

      hover:bg-red-500/10
      hover:text-red-300
      active:scale-[0.98]

      disabled:cursor-not-allowed
      disabled:opacity-40
      disabled:pointer-events-none
    "
              >
                {isLoggingOut ? (
                  <>
                    <span className="h-[18px] w-[18px] animate-spin rounded-full border-2 border-red-400/30 border-t-red-400" />
                    <span>Đang đăng xuất...</span>
                  </>
                ) : (
                  <>
                    <LogOut size={18} />
                    <span>Đăng xuất</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
