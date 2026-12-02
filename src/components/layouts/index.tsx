
import { useState } from "react";
import { Outlet } from "react-router-dom";

import Navbar from "./navBar";
import Header from "./header";

export default function DefaultLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleOpenMenu = () => {
    setMobileOpen(true);
  };

  const handleCloseMenu = () => {
    setMobileOpen(false);
  };

  return (
    <div className="
      flex
      min-h-screen
      w-full
      overflow-x-clip
      bg-slate-50
    ">
      {/* Sidebar */}
      <Navbar
        mobileOpen={mobileOpen}
        onClose={handleCloseMenu}
      />

      {/* Main */}
      <div className="
        flex
        min-h-screen
        min-w-0
        flex-1
        flex-col
      ">
        {/* Header */}
        <Header onMenuClick={handleOpenMenu} />

        {/* Page Content */}
        <main className="
          min-w-0
          w-full
          flex-1
          p-3
          sm:p-5
          lg:p-6
          xl:p-8
        ">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
