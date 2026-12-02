
import { Menu, Bell } from "lucide-react";

interface HeaderProps {
  onMenuClick: () => void;
}

export default function Header({ onMenuClick }: HeaderProps) {

  return (
    <header
      className="
        sticky
        top-0
        z-30
        flex
        h-16
        w-full
        shrink-0
        items-center
        justify-between
        gap-3
        border-b
        border-slate-200
        bg-white
        px-3
        sm:px-5
        lg:px-6
      "
    >
      {/* Left */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Mở menu"
          className="
            flex
            h-10
            w-10
            shrink-0
            items-center
            justify-center
            rounded-lg
            text-slate-600
            transition
            hover:bg-slate-100
            lg:hidden
          "
        >
          <Menu size={22} />
        </button>

        <div className="min-w-0">
          <h1
            className="
              truncate
              text-base
              font-semibold
              text-slate-800
              sm:text-lg
            "
          >
            Quản trị hệ thống
          </h1>

          <p className="hidden text-xs text-slate-500 sm:block">
            Quản lý cửa hàng của bạn
          </p>
        </div>
      </div>
        {/* Notification */}
        <button
          type="button"
          aria-label="Thông báo"
          className="
            relative
            flex
            h-10
            w-10
            items-center
            justify-center
            rounded-lg
            text-slate-600
            transition
            hover:bg-slate-100
          "
        >
          <Bell size={20} />

          <span
            className="
              absolute
              right-2
              top-2
              h-2
              w-2
              rounded-full
              bg-red-500
            "
          />
        </button>
    </header>
  );
}
