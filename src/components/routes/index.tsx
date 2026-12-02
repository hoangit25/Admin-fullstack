import { createBrowserRouter } from "react-router-dom";

// Layout
import DefaultLayout from "../layouts/index";

// Pages
import DashboardPage from "../pages/Dashboard/index";
import ProductsPage from "../pages/products/index";
import ProtectedRoute from "./protectedRoute";
import GuestRoute from "./guestRoute";
import OrderList from "../pages/orders/index";
import UsersPage from "../pages/users/index";
import LoginPage from "../pages/auth/login";
import ChatDashboard from "../pages/help/chat";
import SupportDashboardPage from "../pages/help/support-dashboard";
import AdminTicketManagementPage from "../pages/help/ticket-management";
import AdminTicketDetailPage from "../pages/help/ticket-detail";

export const router = createBrowserRouter([
  // -------------------------------------------------------------
  // 1. GUEST ONLY ROUTES (Chưa đăng nhập mới vào được)
  // -------------------------------------------------------------
  {
    element: <GuestRoute />,
    children: [
      {
        path: "/login",
        element: <LoginPage />,
      },
    ],
  },

  // -------------------------------------------------------------
  // 2. ADMIN PROTECTED ROUTES (Bảo vệ: Cần đăng nhập tài khoản)
  // -------------------------------------------------------------
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: "/admin",
        element: <DefaultLayout />,
        children: [
          // Dashboard
          {
            index: true,
            element: <DashboardPage />,
          },

          // Products
          {
            path: "products",
            element: <ProductsPage />,
          },

          // Orders
          {
            path: "orders",
            element: <OrderList />,
          },

          // Users & Customers
          {
            path: "customers",
            element: <UsersPage />,
          },
          {
            path: "users",
            element: <UsersPage />,
          },
          // Support Center & Helpdesk
          {
            path: "support",
            element: <SupportDashboardPage />,
          },
          {
            path: "support/chat",
            element: <ChatDashboard />,
          },
          {
            path: "support/tickets",
            element: <AdminTicketManagementPage />,
          },
          {
            path: "support/tickets/:id",
            element: <AdminTicketDetailPage />,
          },
          {
            path: "help",
            element: <ChatDashboard />,
          },
        ],
      },
    ],
  },

  // -------------------------------------------------------------
  // 3. 404 ROUTE
  // -------------------------------------------------------------
  {
    path: "*",
    element: (
      <div className="flex min-h-screen items-center justify-center">
        <h1 className="text-2xl font-bold">404 - Trang không tồn tại</h1>
      </div>
    ),
  },
]);
