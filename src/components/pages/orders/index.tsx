import React, { useState, useMemo } from "react";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
  CreditCard,
  Package,
  Eye,
  X,
  CheckCircle2,
  AlertCircle,
  Clock,
  Truck,
  CheckCheck,
  Ban,
  RotateCcw,
  Download,
  DollarSign,
  ShoppingCart,
  Loader2,
  User as UserIcon,
  Phone,
  BadgeAlert,
  Users,
  TrendingUp,
  UserCheck,
  Calendar,
} from "lucide-react";
import type {
  Order,
  OrderStatus,
  PaymentStatus,
  OrderStats,
  TopCustomer,
} from "../../../types/order.type";
import {
  useOrdersQuery,
  useOrderStatsQuery,
  useUpdateOrderStatusMutation,
  useUpdatePaymentStatusMutation,
  useDeleteOrderMutation,
} from "../../../hooks/useOrders";

// ==================== STYLES & BADGES ====================

const paymentBadgeStyles: Record<PaymentStatus, { bg: string; text: string; label: string }> = {
  PAID: { bg: "bg-emerald-50 border-emerald-200", text: "text-emerald-700", label: "Đã thanh toán" },
  PENDING: { bg: "bg-amber-50 border-amber-200", text: "text-amber-700", label: "Chờ thanh toán" },
  FAILED: { bg: "bg-red-50 border-red-200", text: "text-red-600", label: "Thất bại" },
  REFUNDED: { bg: "bg-purple-50 border-purple-200", text: "text-purple-700", label: "Đã hoàn tiền" },
};

const orderStatusBadgeStyles: Record<
  OrderStatus,
  { bg: string; text: string; label: string; icon: React.ElementType }
> = {
  PENDING: { bg: "bg-amber-50 border-amber-200", text: "text-amber-700", label: "Chờ xác nhận", icon: Clock },
  CONFIRMED: { bg: "bg-blue-50 border-blue-200", text: "text-blue-700", label: "Đã xác nhận", icon: CheckCircle2 },
  PROCESSING: { bg: "bg-indigo-50 border-indigo-200", text: "text-indigo-700", label: "Đang xử lý", icon: Package },
  SHIPPING: { bg: "bg-purple-50 border-purple-200", text: "text-purple-700", label: "Đang giao hàng", icon: Truck },
  DELIVERED: { bg: "bg-emerald-50 border-emerald-200", text: "text-emerald-700", label: "Đã giao hàng", icon: CheckCheck },
  CANCELLED: { bg: "bg-red-50 border-red-200", text: "text-red-600", label: "Đã hủy", icon: Ban },
  RETURNED: { bg: "bg-gray-100 border-gray-300", text: "text-gray-700", label: "Đã hoàn trả", icon: RotateCcw },
};

const formatCurrency = (amount: number = 0): string => {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(amount);
};

const formatDateTime = (dateString?: string): { date: string; time: string } => {
  if (!dateString) return { date: "N/A", time: "" };
  try {
    const d = new Date(dateString);
    return {
      date: d.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }),
      time: d.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
  } catch {
    return { date: dateString, time: "" };
  }
};

// Helper tính toán các khoảng ngày
const formatDateToISO = (d: Date): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getMonthDateRange = (targetDate: Date = new Date()) => {
  const start = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1);
  const end = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0);
  return {
    startDate: formatDateToISO(start),
    endDate: formatDateToISO(end),
  };
};

// ==================== MAIN COMPONENT ====================

export default function OrderList() {
  // Query parameters
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>("");
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<string>("");

  // Bộ lọc thời gian (Mặc định: chỉ hiện các đơn hàng trong tháng hiện tại)
  const initialMonthRange = useMemo(() => getMonthDateRange(), []);
  const [datePreset, setDatePreset] = useState<string>("this_month");
  const [startDate, setStartDate] = useState<string>(initialMonthRange.startDate);
  const [endDate, setEndDate] = useState<string>(initialMonthRange.endDate);

  const handleDatePresetChange = (preset: string) => {
    setDatePreset(preset);
    setPage(1);

    const now = new Date();
    if (preset === "this_month") {
      const range = getMonthDateRange(now);
      setStartDate(range.startDate);
      setEndDate(range.endDate);
    } else if (preset === "today") {
      const today = formatDateToISO(now);
      setStartDate(today);
      setEndDate(today);
    } else if (preset === "last_7_days") {
      const past7 = new Date();
      past7.setDate(now.getDate() - 6);
      setStartDate(formatDateToISO(past7));
      setEndDate(formatDateToISO(now));
    } else if (preset === "last_30_days") {
      const past30 = new Date();
      past30.setDate(now.getDate() - 29);
      setStartDate(formatDateToISO(past30));
      setEndDate(formatDateToISO(now));
    } else if (preset === "last_month") {
      const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const range = getMonthDateRange(prevMonth);
      setStartDate(range.startDate);
      setEndDate(range.endDate);
    } else if (preset === "all") {
      setStartDate("");
      setEndDate("");
    }
  };

  // Selections
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);

  // Modals & Active state
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);
  const [statusModalOrder, setStatusModalOrder] = useState<Order | null>(null);
  const [newOrderStatus, setNewOrderStatus] = useState<OrderStatus>("CONFIRMED");
  const [newPaymentStatus, setNewPaymentStatus] = useState<PaymentStatus>("PAID");
  const [statusNote, setStatusNote] = useState("");
  const [deletingOrder, setDeletingOrder] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  // Toast notification
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  // ==================== TANSTACK QUERY ====================

  const {
    data: ordersData,
    isLoading,
    isFetching,
  } = useOrdersQuery({
    page,
    limit,
    search: search.trim() || undefined,
    orderStatus: orderStatusFilter || undefined,
    paymentStatus: paymentStatusFilter || undefined,
    paymentMethod: paymentMethodFilter || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });

  const rawOrders = ordersData?.orders || [];

  // Đảm bảo đơn hàng hiển thị chuẩn xác theo khoảng thời gian đã chọn (Client-side fallback)
  const orders = useMemo(() => {
    if (!startDate && !endDate) return rawOrders;

    return rawOrders.filter((order) => {
      if (!order.createdAt) return true;
      const orderTime = new Date(order.createdAt).getTime();
      if (isNaN(orderTime)) return true;

      if (startDate) {
        const startTime = new Date(startDate + "T00:00:00").getTime();
        if (orderTime < startTime) return false;
      }
      if (endDate) {
        const endTime = new Date(endDate + "T23:59:59.999").getTime();
        if (orderTime > endTime) return false;
      }
      return true;
    });
  }, [rawOrders, startDate, endDate]);

  const hasDateFilter = Boolean(startDate || endDate);

  const pagination = useMemo(() => {
    const meta = ordersData?.meta;
    let effectiveTotal = meta?.totalItems ?? orders.length;

    if (hasDateFilter) {
      if (orders.length === 0) {
        effectiveTotal = 0;
      } else if (rawOrders.length > orders.length) {
        // Backend chưa áp dụng lọc ngày (client đã lọc bớt đơn ngoài khoảng thời gian)
        effectiveTotal = orders.length;
      }
    }

    return {
      totalItems: effectiveTotal,
      page: meta?.page || page,
      limit: meta?.limit || limit,
      totalPages: Math.ceil(effectiveTotal / (meta?.limit || limit)) || 1,
      hasNextPage: meta?.hasNextPage || false,
      hasPrevPage: meta?.hasPrevPage || false,
    };
  }, [ordersData?.meta, rawOrders.length, orders.length, hasDateFilter, page, limit]);

  const { data: stats } = useOrderStatsQuery({
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });

  // Tự động tổng hợp dữ liệu thống kê: chuẩn xác theo đúng bộ lọc ngày, tháng, năm đã chọn
  const effectiveStats: OrderStats = useMemo(() => {
    // 1. Nếu có bộ lọc thời gian và không có đơn hàng nào trong khoảng đó -> Toàn bộ chỉ số về 0
    if (hasDateFilter && orders.length === 0) {
      return {
        totalOrders: 0,
        totalRevenue: 0,
        pendingOrders: 0,
        confirmedOrders: 0,
        processingOrders: 0,
        shippingOrders: 0,
        deliveredOrders: 0,
        cancelledOrders: 0,
        paidOrders: 0,
        unpaidOrders: 0,
        totalCustomers: 0,
        repeatCustomers: 0,
        repeatRate: 0,
        averageOrderValue: 0,
        memberOrders: 0,
        guestOrders: 0,
        topCustomers: [],
      };
    }

    // 2. Nếu API stats từ backend đã có và khớp với số đơn thực tế (hoặc khi không lọc ngày)
    if (
      stats &&
      (!hasDateFilter ||
        stats.totalOrders === pagination.totalItems ||
        (rawOrders.length === orders.length && stats.totalOrders === orders.length))
    ) {
      return stats;
    }

    // 3. Tự động tính toán chuẩn xác từ danh sách đơn hàng thực tế trong khoảng thời gian đã chọn
    let totalRevenue = 0;
    let pendingOrders = 0;
    let confirmedOrders = 0;
    let processingOrders = 0;
    let shippingOrders = 0;
    let deliveredOrders = 0;
    let cancelledOrders = 0;
    let paidOrders = 0;
    let unpaidOrders = 0;
    let memberOrders = 0;
    let guestOrders = 0;

    const customerMap = new Map<
      string,
      { fullName: string; phone: string; email: string; orderCount: number; totalSpent: number }
    >();

    orders.forEach((o) => {
      const orderTotal = o.pricing?.totalAmount || (o as any).totalAmount || 0;
      const isPaid = o.paymentStatus === "PAID";
      const isDelivered = o.orderStatus === "DELIVERED";
      const isCancelled = o.orderStatus === "CANCELLED";

      // Doanh thu thực tế: chỉ tính các đơn đã thanh toán hoặc đã giao hàng thành công (không tính đơn huỷ)
      if (!isCancelled && (isPaid || isDelivered)) {
        totalRevenue += orderTotal;
      }

      if (o.orderStatus === "PENDING") pendingOrders++;
      else if (o.orderStatus === "CONFIRMED") confirmedOrders++;
      else if (o.orderStatus === "PROCESSING") processingOrders++;
      else if (o.orderStatus === "SHIPPING") shippingOrders++;
      else if (o.orderStatus === "DELIVERED") deliveredOrders++;
      else if (o.orderStatus === "CANCELLED") cancelledOrders++;

      if (o.paymentStatus === "PAID") paidOrders++;
      else unpaidOrders++;

      if (o.userId) memberOrders++;
      else guestOrders++;

      // Thu thập thông tin khách hàng từ data đơn hàng thực tế
      const custName = o.shippingAddress?.fullName || "Khách hàng";
      const custPhone = o.shippingAddress?.phone || "";
      const custEmail = (typeof o.userId === "object" && o.userId ? (o.userId as any).email : "") || "";
      const custKey = custPhone || custName;

      const existing = customerMap.get(custKey) || {
        fullName: custName,
        phone: custPhone,
        email: custEmail,
        orderCount: 0,
        totalSpent: 0,
      };

      existing.orderCount += 1;
      if (!isCancelled && (isPaid || isDelivered)) {
        existing.totalSpent += orderTotal;
      }
      customerMap.set(custKey, existing);
    });

    const totalOrders = orders.length;
    const totalCustomers = customerMap.size;
    let repeatCustomers = 0;
    customerMap.forEach((cust) => {
      if (cust.orderCount > 1) repeatCustomers++;
    });

    const repeatRate = totalCustomers > 0 ? Math.round((repeatCustomers / totalCustomers) * 100) : 0;
    const validOrdersForAov = orders.filter(
      (o) => o.orderStatus !== "CANCELLED" && (o.paymentStatus === "PAID" || o.orderStatus === "DELIVERED")
    ).length;
    const averageOrderValue = validOrdersForAov > 0 ? Math.round(totalRevenue / validOrdersForAov) : 0;

    const topCustomers: TopCustomer[] = Array.from(customerMap.entries())
      .map(([key, val]) => ({
        _id: key,
        fullName: val.fullName,
        phone: val.phone,
        email: val.email,
        orderCount: val.orderCount,
        totalSpent: val.totalSpent,
      }))
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, 5);

    return {
      totalOrders,
      totalRevenue,
      pendingOrders,
      confirmedOrders,
      processingOrders,
      shippingOrders,
      deliveredOrders,
      cancelledOrders,
      paidOrders,
      unpaidOrders,
      totalCustomers,
      repeatCustomers,
      repeatRate,
      averageOrderValue,
      memberOrders,
      guestOrders,
      topCustomers,
    };
  }, [stats, orders, rawOrders.length, hasDateFilter, pagination.totalItems]);

  const updateStatusMutation = useUpdateOrderStatusMutation();
  const updatePaymentMutation = useUpdatePaymentStatusMutation();
  const deleteMutation = useDeleteOrderMutation();

  const isActionPending =
    updateStatusMutation.isPending ||
    updatePaymentMutation.isPending ||
    deleteMutation.isPending;

  // ==================== HANDLERS ====================

  const toggleSelect = (id: string) => {
    setSelectedOrders((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    const visibleIds = orders.map((o) => o._id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedOrders.includes(id));
    setSelectedOrders(allSelected ? [] : visibleIds);
  };

  const allSelected = orders.length > 0 && orders.every((o) => selectedOrders.includes(o._id));

  // Mở modal cập nhật trạng thái đơn
  const handleOpenStatusModal = (order: Order) => {
    setStatusModalOrder(order);
    setNewOrderStatus(order.orderStatus);
    setNewPaymentStatus(order.paymentStatus);
    setStatusNote("");
  };

  // Lưu cập nhật trạng thái đơn hàng & thanh toán
  const handleSaveStatusUpdate = async () => {
    if (!statusModalOrder) return;
    try {
      // 1. Cập nhật trạng thái đơn nếu có thay đổi
      if (newOrderStatus !== statusModalOrder.orderStatus) {
        await updateStatusMutation.mutateAsync({
          id: statusModalOrder._id,
          status: newOrderStatus,
          note: statusNote.trim() || undefined,
        });
      }

      // 2. Cập nhật trạng thái thanh toán nếu có thay đổi
      if (newPaymentStatus !== statusModalOrder.paymentStatus) {
        await updatePaymentMutation.mutateAsync({
          id: statusModalOrder._id,
          paymentStatus: newPaymentStatus,
          note: statusNote.trim() || undefined,
        });
      }

      showToast(`Đã cập nhật đơn hàng ${statusModalOrder.orderCode} thành công!`);
      setStatusModalOrder(null);
      // Nếu đang mở modal xem chi tiết thì cập nhật lại thông tin hiển thị
      if (viewingOrder && viewingOrder._id === statusModalOrder._id) {
        setViewingOrder({
          ...viewingOrder,
          orderStatus: newOrderStatus,
          paymentStatus: newPaymentStatus,
        });
      }
    } catch (err: any) {
      showToast(err.message || "Không thể cập nhật trạng thái đơn hàng", "error");
    }
  };

  // Xác nhận huỷ / xoá đơn hàng
  const handleConfirmDeleteOrCancel = async () => {
    if (!deletingOrder) return;
    try {
      // Nếu đơn chưa huỷ thì chuyển sang CANCELLED
      if (deletingOrder.orderStatus !== "CANCELLED") {
        await updateStatusMutation.mutateAsync({
          id: deletingOrder._id,
          status: "CANCELLED",
          note: cancelReason.trim() || "Huỷ bởi Quản trị viên",
        });
        showToast(`Đã huỷ đơn hàng ${deletingOrder.orderCode}!`);
      } else {
        // Đã huỷ rồi thì cho phép xoá hẳn khỏi database
        await deleteMutation.mutateAsync(deletingOrder._id);
        showToast(`Đã xoá hoàn toàn đơn hàng ${deletingOrder.orderCode}!`);
      }
      setDeletingOrder(null);
      setCancelReason("");
    } catch (err: any) {
      showToast(err.message || "Thao tác thất bại", "error");
    }
  };

  // Xác nhận xoá hàng loạt các đơn hàng đã chọn
  const handleConfirmBulkDelete = async () => {
    if (selectedOrders.length === 0) return;
    try {
      setIsBulkDeleting(true);
      const results = await Promise.allSettled(
        selectedOrders.map((id) => deleteMutation.mutateAsync(id))
      );
      const succeeded = results.filter((r) => r.status === "fulfilled").length;
      const failed = results.length - succeeded;

      if (failed === 0) {
        showToast(`Đã xóa vĩnh viễn ${succeeded} đơn hàng đã chọn!`);
      } else if (succeeded > 0) {
        showToast(`Đã xóa ${succeeded} đơn hàng, ${failed} đơn thất bại.`, "error");
      } else {
        showToast("Không thể xóa các đơn hàng đã chọn.", "error");
      }

      setSelectedOrders([]);
      setIsBulkDeleteModalOpen(false);
    } catch (err: any) {
      showToast(err.message || "Xóa hàng loạt thất bại", "error");
    } finally {
      setIsBulkDeleting(false);
    }
  };

  // Xuất file CSV danh sách đơn hàng
  const handleExportCSV = () => {
    if (orders.length === 0) {
      showToast("Không có dữ liệu đơn hàng để xuất", "error");
      return;
    }

    const headers = [
      "Mã đơn hàng",
      "Khách hàng",
      "Số điện thoại",
      "Địa chỉ giao hàng",
      "Thành phố",
      "Phương thức thanh toán",
      "Trạng thái thanh toán",
      "Trạng thái đơn hàng",
      "Tổng tiền (VNĐ)",
      "Ngày tạo",
    ];

    const rows = orders.map((o) => [
      o.orderCode,
      o.shippingAddress?.fullName || "",
      o.shippingAddress?.phone || "",
      `"${o.shippingAddress?.address || ""}"`,
      o.shippingAddress?.city || "",
      o.paymentMethod,
      o.paymentStatus,
      o.orderStatus,
      o.pricing?.totalAmount || 0,
      new Date(o.createdAt).toLocaleString("vi-VN"),
    ]);

    const csvContent =
      "\uFEFF" +
      [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `orders_${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("Xuất file CSV thành công!");
  };

  return (
    <div className="min-h-screen bg-[#f8f9fc] p-3 sm:p-5 lg:p-8">
      <div className="mx-auto w-full max-w-7xl">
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
              <h1 className="text-xl font-bold text-slate-800 sm:text-2xl">
                Quản lý Đơn hàng
              </h1>
              {isFetching && !isLoading && (
                <span className="flex items-center gap-1 text-[11px] font-medium text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md animate-pulse">
                  <Loader2 size={12} className="animate-spin" /> Đang đồng bộ...
                </span>
              )}
            </div>
            <nav className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400 sm:text-sm">
              <span>Admin</span>
              <span>/</span>
              <span className="font-medium text-indigo-600">Đơn hàng</span>
              <span>/</span>
              <span className="inline-flex items-center gap-1 rounded bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                <Calendar size={12} />
                {datePreset === "this_month"
                  ? `Tháng ${new Date().getMonth() + 1}/${new Date().getFullYear()}`
                  : datePreset === "all"
                  ? "Tất cả thời gian"
                  : startDate && endDate
                  ? `${startDate} → ${endDate}`
                  : "Khoảng ngày đã chọn"}
              </span>
              <span>/</span>
              <span>Tổng {pagination.totalItems} đơn</span>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              type="button"
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
            >
              <Download size={16} />
              <span>Xuất CSV</span>
            </button>
          </div>
        </div>

        {/* ==================== STAT CARDS (TỪ DỮ LIỆU ĐƠN HÀNG & KHÁCH HÀNG) ==================== */}
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
          {/* Card 1: Doanh thu thực tế */}
          <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-400 sm:text-sm">Doanh thu thực tế</p>
                <p className="mt-1 text-lg font-bold text-emerald-600 sm:text-2xl truncate">
                  {formatCurrency(effectiveStats.totalRevenue)}
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <DollarSign size={22} />
              </div>
            </div>
            <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500">
              <TrendingUp size={13} className="text-emerald-500 shrink-0" />
              <span className="truncate">
                TB/đơn: <b className="text-slate-800">{formatCurrency(effectiveStats.averageOrderValue)}</b>
              </span>
            </div>
          </div>

          {/* Card 2: Khách hàng mua sắm (Customer Metric) */}
          <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-400 sm:text-sm">Khách hàng mua hàng</p>
                <p className="mt-1 text-xl font-bold text-slate-800 sm:text-2xl">
                  {effectiveStats.totalCustomers}{" "}
                  <span className="text-xs font-normal text-slate-400">người</span>
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                <Users size={22} />
              </div>
            </div>
            <div className="mt-2.5 flex items-center gap-1.5 text-xs text-purple-700">
              <UserCheck size={13} className="shrink-0" />
              <span className="truncate">
                Khách quen: <b>{effectiveStats.repeatRate}%</b> ({effectiveStats.repeatCustomers} người mua {">"} 1 lần)
              </span>
            </div>
          </div>

          {/* Card 3: Tổng đơn hàng & Phân loại người dùng */}
          <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-400 sm:text-sm">Tổng đơn phát sinh</p>
                <p className="mt-1 text-xl font-bold text-slate-800 sm:text-2xl">
                  {effectiveStats.totalOrders}{" "}
                  <span className="text-xs font-normal text-slate-400">đơn</span>
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <ShoppingCart size={22} />
              </div>
            </div>
            <p className="mt-2.5 text-xs text-slate-500 truncate">
              Thành viên: <b className="text-blue-600">{effectiveStats.memberOrders}</b> • Vãng lai:{" "}
              <b className="text-slate-600">{effectiveStats.guestOrders}</b>
            </p>
          </div>

          {/* Card 4: Đơn hàng cần xử lý ngay */}
          <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-400 sm:text-sm">Cần xử lý ngay</p>
                <p className="mt-1 text-xl font-bold text-amber-600 sm:text-2xl">
                  {effectiveStats.pendingOrders}{" "}
                  <span className="text-xs font-normal text-slate-400">đơn chờ</span>
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <Clock size={22} />
              </div>
            </div>
            <p className="mt-2.5 text-xs text-slate-500 truncate">
              Đang giao: <b className="text-indigo-600">{effectiveStats.shippingOrders}</b> • Đã xong:{" "}
              <b className="text-emerald-600">{effectiveStats.deliveredOrders}</b>
            </p>
          </div>
        </div>

        {/* ==================== STRIP: TOP KHÁCH HÀNG NỔI BẬT TỪ DATA ĐƠN HÀNG ==================== */}
        {effectiveStats.topCustomers && effectiveStats.topCustomers.length > 0 && (
          <div className="mb-6 rounded-xl border border-indigo-100 bg-gradient-to-r from-indigo-50/70 via-purple-50/50 to-white p-3.5 sm:p-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white text-xs font-bold shrink-0">
                  <Users size={14} />
                </span>
                <div>
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                    Top Khách hàng mua nhiều nhất (Từ dữ liệu thực tế)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Bấm vào tên khách để lọc nhanh danh sách đơn hàng tương ứng
                  </p>
                </div>
              </div>

              {/* Danh sách các khách hàng tiêu biểu */}
              <div className="flex flex-wrap items-center gap-2">
                {effectiveStats.topCustomers.map((c) => (
                  <button
                    key={c._id}
                    type="button"
                    onClick={() => {
                      setSearch(c.phone || c.fullName);
                      setPage(1);
                    }}
                    title={`Click để lọc đơn của ${c.fullName}`}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:border-indigo-400 hover:bg-indigo-50/50 hover:text-indigo-700 cursor-pointer"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold text-indigo-700">
                      {(c.fullName || "U").charAt(0).toUpperCase()}
                    </span>
                    <span className="font-semibold text-slate-800">{c.fullName}</span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
                      {c.orderCount} đơn
                    </span>
                    <span className="font-bold text-emerald-600 text-[11px]">
                      {formatCurrency(c.totalSpent)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* MAIN ORDERS CONTAINER */}
        <div className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-xs">
          {/* TOOLBAR & FILTERS */}
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              {/* Search */}
              <div className="relative flex-1 max-w-md">
                <Search
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Tìm theo mã đơn, họ tên, số điện thoại..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/60 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              {/* Quick Filters (Giữ nguyên UI gốc) */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Order Status */}
                <select
                  value={orderStatusFilter}
                  onChange={(e) => {
                    setOrderStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-700 outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="">Tất cả trạng thái đơn</option>
                  <option value="PENDING">Chờ xác nhận</option>
                  <option value="CONFIRMED">Đã xác nhận</option>
                  <option value="PROCESSING">Đang xử lý</option>
                  <option value="SHIPPING">Đang giao hàng</option>
                  <option value="DELIVERED">Đã giao hàng</option>
                  <option value="CANCELLED">Đã hủy</option>
                  <option value="RETURNED">Đã hoàn trả</option>
                </select>

                {/* Payment Status */}
                <select
                  value={paymentStatusFilter}
                  onChange={(e) => {
                    setPaymentStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-700 outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="">Tất cả thanh toán</option>
                  <option value="PAID">Đã thanh toán</option>
                  <option value="PENDING">Chưa thanh toán</option>
                  <option value="FAILED">Thất bại</option>
                  <option value="REFUNDED">Đã hoàn tiền</option>
                </select>

                {/* Payment Method */}
                <select
                  value={paymentMethodFilter}
                  onChange={(e) => {
                    setPaymentMethodFilter(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-700 outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="">Tất cả phương thức</option>
                  <option value="COD">COD (Tiền mặt)</option>
                  <option value="VNPAY">VNPay (Chuyển khoản)</option>
                </select>

                {/* Reset button cho các bộ lọc trên */}
                {(search ||
                  orderStatusFilter ||
                  paymentStatusFilter ||
                  paymentMethodFilter) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setOrderStatusFilter("");
                      setPaymentStatusFilter("");
                      setPaymentMethodFilter("");
                      setPage(1);
                    }}
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100 cursor-pointer"
                  >
                    Xóa lọc
                  </button>
                )}
              </div>
            </div>

            {/* DÒNG DƯỚI: SỐ LƯỢNG HIỂN THỊ (BÊN TRÁI) & BỘ LỌC THỜI GIAN (BÊN PHẢI) */}
            <div className="flex flex-col gap-2.5 pt-2.5 border-t border-slate-100/80 sm:flex-row sm:items-center sm:justify-between">
              {/* Entries per page (Bên trái) */}
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>Hiển thị</span>
                <select
                  value={limit}
                  onChange={(e) => {
                    setLimit(Number(e.target.value));
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
                <span>đơn hàng mỗi trang</span>
              </div>

              {/* Bộ lọc khoảng ngày (Thẳng hàng bên phải) */}
              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                {/* Dropdown chọn mốc thời gian */}
                <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 shadow-2xs">
                  <Calendar size={14} className="text-indigo-600 shrink-0" />
                  <select
                    value={datePreset}
                    onChange={(e) => handleDatePresetChange(e.target.value)}
                    className="bg-transparent font-medium text-slate-700 outline-none cursor-pointer"
                  >
                    <option value="this_month">Tháng này (Mặc định)</option>
                    <option value="today">Hôm nay</option>
                    <option value="last_7_days">7 ngày qua</option>
                    <option value="last_30_days">30 ngày qua</option>
                    <option value="last_month">Tháng trước</option>
                    <option value="custom">Tùy chọn khoảng ngày</option>
                    <option value="all">Tất cả thời gian</option>
                  </select>
                </div>

                {/* Ô chọn ngày chi tiết (Từ ngày - Đến ngày) */}
                {(datePreset === "custom" || startDate || endDate) && (
                  <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50/80 px-2.5 py-1 text-xs text-slate-600">
                    <span className="text-slate-400 text-[11px]">Từ</span>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => {
                        setStartDate(e.target.value);
                        setDatePreset("custom");
                        setPage(1);
                      }}
                      className="bg-transparent text-slate-700 outline-none cursor-pointer text-xs"
                    />
                    <span className="text-slate-400 text-[11px]">Đến</span>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => {
                        setEndDate(e.target.value);
                        setDatePreset("custom");
                        setPage(1);
                      }}
                      className="bg-transparent text-slate-700 outline-none cursor-pointer text-xs"
                    />
                  </div>
                )}

                {/* Nút reset về tháng này khi đang lọc ngày khác */}
                {datePreset !== "this_month" && (
                  <button
                    type="button"
                    onClick={() => handleDatePresetChange("this_month")}
                    className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-100 cursor-pointer"
                    title="Trở về lọc tháng hiện tại"
                  >
                    Về tháng này
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* BULK ACTION BAR */}
          {selectedOrders.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 bg-indigo-50/70 px-4 py-2.5 sm:px-6">
              <span className="text-xs sm:text-sm font-semibold text-indigo-700">
                Đang chọn {selectedOrders.length} đơn hàng
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedOrders([])}
                  className="text-xs font-medium text-indigo-600 hover:underline cursor-pointer"
                >
                  Bỏ chọn tất cả
                </button>
                <button
                  type="button"
                  onClick={() => setIsBulkDeleteModalOpen(true)}
                  disabled={isBulkDeleting}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-600 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                >
                  <Trash2 size={13} />
                  <span>Xóa tất cả ({selectedOrders.length})</span>
                </button>
              </div>
            </div>
          )}

          {/* TABLE (DESKTOP & TABLET) */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[1050px] text-left">
              <thead className="bg-[#f8fafc] text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-5 py-3.5 w-12">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      className="h-4 w-4 rounded border-slate-300 accent-indigo-600 cursor-pointer"
                    />
                  </th>
                  <th className="px-5 py-3.5">Mã đơn hàng</th>
                  <th className="px-5 py-3.5">Khách hàng</th>
                  <th className="px-5 py-3.5">Thời gian đặt</th>
                  <th className="px-5 py-3.5">Thanh toán</th>
                  <th className="px-5 py-3.5">Tổng tiền</th>
                  <th className="px-5 py-3.5">Phương thức</th>
                  <th className="px-5 py-3.5">Trạng thái đơn</th>
                  <th className="px-5 py-3.5 text-center">Thao tác</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 text-sm">
                {isLoading ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-16 text-center text-slate-400">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Loader2 size={24} className="animate-spin text-indigo-500" />
                        <span>Đang tải danh sách đơn hàng...</span>
                      </div>
                    </td>
                  </tr>
                ) : orders.length > 0 ? (
                  orders.map((order) => {
                    const statusConfig =
                      orderStatusBadgeStyles[order.orderStatus] || orderStatusBadgeStyles.PENDING;
                    const paymentConfig =
                      paymentBadgeStyles[order.paymentStatus] || paymentBadgeStyles.PENDING;
                    const StatusIcon = statusConfig.icon;
                    const { date, time } = formatDateTime(order.createdAt);

                    return (
                      <tr
                        key={order._id}
                        className="transition-colors hover:bg-slate-50/80 group"
                      >
                        {/* Checkbox */}
                        <td className="px-5 py-4">
                          <input
                            type="checkbox"
                            checked={selectedOrders.includes(order._id)}
                            onChange={() => toggleSelect(order._id)}
                            className="h-4 w-4 rounded border-slate-300 accent-indigo-600 cursor-pointer"
                          />
                        </td>

                        {/* Order Code */}
                        <td className="px-5 py-4">
                          <button
                            type="button"
                            onClick={() => setViewingOrder(order)}
                            className="font-bold text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-1.5"
                          >
                            <span>{order.orderCode}</span>
                          </button>
                          <span className="text-[11px] text-slate-400">
                            {order.items?.length || 0} sản phẩm
                          </span>
                        </td>

                        {/* Customer */}
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-800">
                            {order.shippingAddress?.fullName || "Khách vãng lai"}
                          </p>
                          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <Phone size={11} className="text-slate-400" />
                            {order.shippingAddress?.phone}
                          </p>
                        </td>

                        {/* Order Date */}
                        <td className="px-5 py-4">
                          <p className="text-slate-700 font-medium">{date}</p>
                          <p className="text-xs text-slate-400">{time}</p>
                        </td>

                        {/* Payment Status */}
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold ${paymentConfig.bg} ${paymentConfig.text}`}
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
                            {paymentConfig.label}
                          </span>
                        </td>

                        {/* Total Amount */}
                        <td className="px-5 py-4">
                          <span className="font-bold text-slate-900">
                            {formatCurrency(order.pricing?.totalAmount)}
                          </span>
                        </td>

                        {/* Payment Method */}
                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                            <CreditCard size={12} className="text-slate-500" />
                            {order.paymentMethod === "VNPAY" ? "VNPay" : "Tiền mặt (COD)"}
                          </span>
                        </td>

                        {/* Order Status */}
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${statusConfig.bg} ${statusConfig.text}`}
                          >
                            <StatusIcon size={13} />
                            {statusConfig.label}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {/* Xem chi tiết */}
                            <button
                              type="button"
                              onClick={() => setViewingOrder(order)}
                              title="Xem chi tiết đơn hàng"
                              className="rounded-lg bg-blue-50 p-2 text-blue-600 transition hover:bg-blue-100"
                            >
                              <Eye size={15} />
                            </button>

                            {/* Cập nhật trạng thái */}
                            <button
                              type="button"
                              onClick={() => handleOpenStatusModal(order)}
                              title="Cập nhật trạng thái đơn hàng"
                              className="rounded-lg bg-amber-50 p-2 text-amber-600 transition hover:bg-amber-100"
                            >
                              <Pencil size={15} />
                            </button>

                            {/* Huỷ hoặc xoá */}
                            <button
                              type="button"
                              onClick={() => setDeletingOrder(order)}
                              title={
                                order.orderStatus === "CANCELLED"
                                  ? "Xóa vĩnh viễn đơn hàng"
                                  : "Huỷ đơn hàng"
                              }
                              className="rounded-lg bg-red-50 p-2 text-red-600 transition hover:bg-red-100"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={9} className="px-5 py-14 text-center text-sm text-slate-400">
                      Không tìm thấy đơn hàng nào phù hợp với bộ lọc.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* MOBILE CARDS (MD:HIDDEN) */}
          <div className="space-y-3 p-3 md:hidden">
            {isLoading ? (
              <div className="py-12 text-center text-slate-400">
                <Loader2 size={24} className="mx-auto mb-2 animate-spin text-indigo-500" />
                <span>Đang tải đơn hàng...</span>
              </div>
            ) : orders.length > 0 ? (
              orders.map((order) => {
                const statusConfig =
                  orderStatusBadgeStyles[order.orderStatus] || orderStatusBadgeStyles.PENDING;
                const paymentConfig =
                  paymentBadgeStyles[order.paymentStatus] || paymentBadgeStyles.PENDING;
                const { date, time } = formatDateTime(order.createdAt);

                return (
                  <div
                    key={order._id}
                    className="rounded-xl border border-slate-100 p-4 bg-white shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <input
                          type="checkbox"
                          checked={selectedOrders.includes(order._id)}
                          onChange={() => toggleSelect(order._id)}
                          className="h-4 w-4 shrink-0 accent-indigo-600"
                        />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => setViewingOrder(order)}
                            className="font-bold text-indigo-600 hover:underline"
                          >
                            {order.orderCode}
                          </button>
                          <p className="mt-0.5 truncate text-sm font-semibold text-slate-800">
                            {order.shippingAddress?.fullName}
                          </p>
                        </div>
                      </div>
                      <p className="shrink-0 font-bold text-slate-900">
                        {formatCurrency(order.pricing?.totalAmount)}
                      </p>
                    </div>

                    <div className="my-3 border-t border-slate-100" />

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-slate-400 block mb-0.5">Thời gian:</span>
                        <span className="font-medium text-slate-700">
                          {date} ({time})
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block mb-0.5">Phương thức:</span>
                        <span className="font-medium text-slate-700">{order.paymentMethod}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block mb-0.5">Thanh toán:</span>
                        <span
                          className={`inline-block rounded px-2 py-0.5 text-[11px] font-semibold border ${paymentConfig.bg} ${paymentConfig.text}`}
                        >
                          {paymentConfig.label}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block mb-0.5">Trạng thái:</span>
                        <span
                          className={`inline-block rounded px-2 py-0.5 text-[11px] font-semibold border ${statusConfig.bg} ${statusConfig.text}`}
                        >
                          {statusConfig.label}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex justify-end gap-2 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => setViewingOrder(order)}
                        className="flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-600"
                      >
                        <Eye size={13} />
                        Chi tiết
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenStatusModal(order)}
                        className="flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-600"
                      >
                        <Pencil size={13} />
                        Đổi trạng thái
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-12 text-center text-sm text-slate-400">
                Không tìm thấy đơn hàng nào.
              </div>
            )}
          </div>

          {/* PAGINATION FOOTER */}
          {!isLoading && orders.length > 0 && (
            <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-xs text-slate-500 text-center sm:text-left">
                Hiển thị{" "}
                <span className="font-semibold text-slate-800">
                  {Math.min((page - 1) * limit + 1, pagination.totalItems)} -{" "}
                  {Math.min(page * limit, pagination.totalItems)}
                </span>{" "}
                trong tổng số{" "}
                <span className="font-semibold text-slate-800">{pagination.totalItems}</span> đơn
                hàng (Trang {pagination.page} / {pagination.totalPages})
              </p>

              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft size={16} />
                </button>

                <span className="px-2 text-xs font-semibold text-slate-700">
                  {pagination.page} / {pagination.totalPages}
                </span>

                <button
                  type="button"
                  disabled={!pagination.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ==================== MODAL: CHI TIẾT ĐƠN HÀNG (ORDER DETAIL) ==================== */}
        {viewingOrder && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 sm:p-4 backdrop-blur-xs"
            onClick={() => setViewingOrder(null)}
          >
            <div
              className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="mb-4 flex items-start justify-between border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                      Chi tiết Đơn hàng: {viewingOrder.orderCode}
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 text-xs font-semibold ${
                        orderStatusBadgeStyles[viewingOrder.orderStatus]?.bg || "bg-slate-100"
                      } ${orderStatusBadgeStyles[viewingOrder.orderStatus]?.text || "text-slate-700"}`}
                    >
                      {orderStatusBadgeStyles[viewingOrder.orderStatus]?.label || viewingOrder.orderStatus}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    Đặt lúc: {new Date(viewingOrder.createdAt).toLocaleString("vi-VN")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingOrder(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Grid 2 cột: Khách hàng & Thanh toán */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                {/* Cột 1: Thông tin người nhận */}
                <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 space-y-2 text-xs">
                  <h3 className="font-bold text-slate-800 uppercase flex items-center gap-1.5 mb-2">
                    <UserIcon size={14} className="text-indigo-600" />
                    Thông tin giao hàng
                  </h3>
                  <p className="text-slate-700">
                    <span className="text-slate-400">Người nhận:</span>{" "}
                    <b className="text-slate-900">{viewingOrder.shippingAddress?.fullName}</b>
                  </p>
                  <p className="text-slate-700">
                    <span className="text-slate-400">Số điện thoại:</span>{" "}
                    <b className="text-slate-900">{viewingOrder.shippingAddress?.phone}</b>
                  </p>
                  <p className="text-slate-700">
                    <span className="text-slate-400">Email:</span>{" "}
                    {viewingOrder.shippingAddress?.email || "Không có"}
                  </p>
                  <p className="text-slate-700">
                    <span className="text-slate-400">Địa chỉ:</span>{" "}
                    {viewingOrder.shippingAddress?.address},{" "}
                    {viewingOrder.shippingAddress?.city}
                  </p>
                  {viewingOrder.shippingAddress?.note && (
                    <p className="text-slate-600 bg-amber-50 p-2 rounded border border-amber-200 mt-2">
                      <span className="font-semibold text-amber-800">Ghi chú của khách:</span>{" "}
                      {viewingOrder.shippingAddress.note}
                    </p>
                  )}
                </div>

                {/* Cột 2: Thông tin thanh toán */}
                <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 space-y-2 text-xs">
                  <h3 className="font-bold text-slate-800 uppercase flex items-center gap-1.5 mb-2">
                    <CreditCard size={14} className="text-indigo-600" />
                    Thông tin thanh toán
                  </h3>
                  <p className="text-slate-700">
                    <span className="text-slate-400">Phương thức:</span>{" "}
                    <b className="text-slate-900">{viewingOrder.paymentMethod}</b>
                  </p>
                  <p className="text-slate-700">
                    <span className="text-slate-400">Trạng thái:</span>{" "}
                    <span
                      className={`inline-block px-2 py-0.5 rounded font-semibold border ${
                        paymentBadgeStyles[viewingOrder.paymentStatus]?.bg
                      } ${paymentBadgeStyles[viewingOrder.paymentStatus]?.text}`}
                    >
                      {paymentBadgeStyles[viewingOrder.paymentStatus]?.label}
                    </span>
                  </p>
                  {viewingOrder.transactionNo && (
                    <p className="text-slate-700">
                      <span className="text-slate-400">Mã giao dịch ngân hàng:</span>{" "}
                      <b className="text-slate-900">{viewingOrder.transactionNo}</b>
                    </p>
                  )}
                  {viewingOrder.bankCode && (
                    <p className="text-slate-700">
                      <span className="text-slate-400">Ngân hàng:</span>{" "}
                      <b className="text-slate-900">{viewingOrder.bankCode}</b>
                    </p>
                  )}
                  {viewingOrder.paidAt && (
                    <p className="text-slate-700">
                      <span className="text-slate-400">Thời gian thanh toán:</span>{" "}
                      {new Date(viewingOrder.paidAt).toLocaleString("vi-VN")}
                    </p>
                  )}
                </div>
              </div>

              {/* Danh sách sản phẩm */}
              <div className="mb-5">
                <h3 className="text-xs font-bold text-slate-800 uppercase mb-2 flex items-center gap-1.5">
                  <Package size={14} className="text-indigo-600" />
                  Sản phẩm đã đặt ({viewingOrder.items?.length || 0})
                </h3>
                <div className="rounded-xl border border-slate-100 overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 uppercase">
                      <tr>
                        <th className="p-3">Sản phẩm</th>
                        <th className="p-3 text-center">Đơn giá</th>
                        <th className="p-3 text-center">Số lượng</th>
                        <th className="p-3 text-right">Thành tiền</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {viewingOrder.items?.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="p-3 flex items-center gap-2.5">
                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.name}
                                className="h-10 w-10 rounded-lg object-cover border border-slate-100 shrink-0"
                              />
                            ) : (
                              <div className="h-10 w-10 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 text-slate-400">
                                <Package size={18} />
                              </div>
                            )}
                            <div>
                              <p className="font-semibold text-slate-800">{item.name}</p>
                              {item.sku && <p className="text-[11px] text-slate-400">SKU: {item.sku}</p>}
                            </div>
                          </td>
                          <td className="p-3 text-center text-slate-600">
                            {formatCurrency(item.price)}
                          </td>
                          <td className="p-3 text-center font-bold text-slate-800">
                            {item.quantity}
                          </td>
                          <td className="p-3 text-right font-bold text-slate-900">
                            {formatCurrency(item.subtotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Bảng tính tổng tiền */}
              <div className="flex justify-end mb-6">
                <div className="w-full sm:w-72 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Tạm tính tiền hàng:</span>
                    <span>{formatCurrency(viewingOrder.pricing?.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Phí vận chuyển:</span>
                    <span>{formatCurrency(viewingOrder.pricing?.shippingFee)}</span>
                  </div>
                  {viewingOrder.pricing?.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-medium">
                      <span>Giảm giá khuyến mãi:</span>
                      <span>-{formatCurrency(viewingOrder.pricing?.discountAmount)}</span>
                    </div>
                  )}
                  <div className="my-2 border-t border-slate-200" />
                  <div className="flex justify-between text-sm font-bold text-slate-900">
                    <span>Tổng thanh toán:</span>
                    <span className="text-indigo-600 text-base">
                      {formatCurrency(viewingOrder.pricing?.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Timeline lịch sử đơn hàng */}
              {viewingOrder.statusHistory && viewingOrder.statusHistory.length > 0 && (
                <div className="border-t border-slate-100 pt-4 mb-4">
                  <h3 className="text-xs font-bold text-slate-800 uppercase mb-3 flex items-center gap-1.5">
                    <Clock size={14} className="text-indigo-600" />
                    Lịch sử xử lý đơn hàng
                  </h3>
                  <div className="space-y-3 relative pl-4 before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 text-xs">
                    {viewingOrder.statusHistory.map((hist, i) => (
                      <div key={i} className="relative flex items-start gap-2">
                        <span className="h-3 w-3 rounded-full bg-indigo-500 ring-4 ring-white shrink-0 mt-0.5" />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-800">{hist.status}</span>
                            <span className="text-[11px] text-slate-400">
                              {new Date(hist.changedAt).toLocaleString("vi-VN")}
                            </span>
                          </div>
                          {hist.note && <p className="text-slate-500 mt-0.5">{hist.note}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions Footer trong Modal */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    handleOpenStatusModal(viewingOrder);
                  }}
                  className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                >
                  <Pencil size={14} />
                  Cập nhật trạng thái đơn này
                </button>

                <button
                  type="button"
                  onClick={() => setViewingOrder(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== MODAL: CẬP NHẬT TRẠNG THÁI (STATUS MODAL) ==================== */}
        {statusModalOrder && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
            onClick={() => setStatusModalOrder(null)}
          >
            <div
              className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900">
                  Cập nhật: {statusModalOrder.orderCode}
                </h3>
                <button
                  type="button"
                  onClick={() => setStatusModalOrder(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4 text-xs">
                {/* Trạng thái đơn hàng */}
                <div>
                  <label className="mb-1 block font-semibold text-slate-700 uppercase">
                    Trạng thái đơn hàng
                  </label>
                  <select
                    value={newOrderStatus}
                    onChange={(e) => setNewOrderStatus(e.target.value as OrderStatus)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-indigo-500"
                  >
                    <option value="PENDING">Chờ xác nhận (PENDING)</option>
                    <option value="CONFIRMED">Đã xác nhận (CONFIRMED)</option>
                    <option value="PROCESSING">Đang đóng gói xử lý (PROCESSING)</option>
                    <option value="SHIPPING">Đang giao hàng (SHIPPING)</option>
                    <option value="DELIVERED">Đã giao hàng thành công (DELIVERED)</option>
                    <option value="CANCELLED">Hủy đơn hàng (CANCELLED)</option>
                    <option value="RETURNED">Hoàn trả hàng (RETURNED)</option>
                  </select>
                </div>

                {/* Trạng thái thanh toán */}
                <div>
                  <label className="mb-1 block font-semibold text-slate-700 uppercase">
                    Trạng thái thanh toán
                  </label>
                  <select
                    value={newPaymentStatus}
                    onChange={(e) => setNewPaymentStatus(e.target.value as PaymentStatus)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-indigo-500"
                  >
                    <option value="PENDING">Chưa thanh toán / Chờ thanh toán</option>
                    <option value="PAID">Đã thanh toán (PAID)</option>
                    <option value="FAILED">Thanh toán thất bại</option>
                    <option value="REFUNDED">Đã hoàn tiền (REFUNDED)</option>
                  </select>
                </div>

                {/* Ghi chú */}
                <div>
                  <label className="mb-1 block font-semibold text-slate-700 uppercase">
                    Ghi chú xử lý (Tùy chọn)
                  </label>
                  <textarea
                    rows={3}
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="VD: Đã đóng gói xong và bàn giao cho đơn vị vận chuyển..."
                    className="w-full rounded-lg border border-slate-200 p-2.5 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setStatusModalOrder(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={isActionPending}
                  onClick={handleSaveStatusUpdate}
                  className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {isActionPending ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      Đang lưu...
                    </>
                  ) : (
                    "Lưu thay đổi"
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== MODAL: HUỶ / XÓA ĐƠN HÀNG ==================== */}
        {deletingOrder && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
            onClick={() => setDeletingOrder(null)}
          >
            <div
              className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 mb-3 text-red-600">
                <div className="rounded-full bg-red-100 p-2.5">
                  <BadgeAlert size={22} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {deletingOrder.orderStatus === "CANCELLED"
                      ? "Xóa vĩnh viễn đơn hàng"
                      : "Xác nhận hủy đơn hàng"}
                  </h3>
                  <p className="text-xs text-slate-500">Mã đơn: {deletingOrder.orderCode}</p>
                </div>
              </div>

              {deletingOrder.orderStatus !== "CANCELLED" ? (
                <div className="space-y-3 text-xs mb-4">
                  <p className="text-slate-600">
                    Khi hủy đơn hàng, hệ thống sẽ tự động <b>hoàn lại tồn kho</b> cho các sản phẩm đã
                    đặt.
                  </p>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700 uppercase">
                      Lý do hủy đơn:
                    </label>
                    <input
                      type="text"
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="VD: Khách hàng đổi ý, hết hàng..."
                      className="w-full rounded-lg border border-slate-200 p-2.5 text-xs outline-none focus:border-red-500"
                    />
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-600 mb-4">
                  Đơn hàng này đã ở trạng thái <b>ĐÃ HỦY</b>. Thao tác này sẽ xóa vĩnh viễn đơn hàng
                  khỏi cơ sở dữ liệu và không thể khôi phục!
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setDeletingOrder(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  disabled={isActionPending}
                  onClick={handleConfirmDeleteOrCancel}
                  className="flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {isActionPending ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      Đang xử lý...
                    </>
                  ) : deletingOrder.orderStatus === "CANCELLED" ? (
                    "Xóa vĩnh viễn"
                  ) : (
                    "Hủy đơn hàng"
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== MODAL: XÓA HÀNG LOẠT ĐƠN HÀNG ĐÃ CHỌN ==================== */}
        {isBulkDeleteModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
            onClick={() => !isBulkDeleting && setIsBulkDeleteModalOpen(false)}
          >
            <div
              className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 mb-3 text-red-600">
                <div className="rounded-full bg-red-100 p-2.5">
                  <BadgeAlert size={22} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Xóa {selectedOrders.length} đơn hàng đã chọn
                  </h3>
                  <p className="text-xs text-slate-500">Hành động không thể khôi phục</p>
                </div>
              </div>

              <p className="text-xs text-slate-600 mb-4">
                Bạn có chắc chắn muốn xóa vĩnh viễn <b>{selectedOrders.length} đơn hàng</b> đang
                chọn khỏi cơ sở dữ liệu không?
              </p>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  disabled={isBulkDeleting}
                  onClick={() => setIsBulkDeleteModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  disabled={isBulkDeleting}
                  onClick={handleConfirmBulkDelete}
                  className="flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {isBulkDeleting ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      Đang xóa...
                    </>
                  ) : (
                    `Xóa tất cả (${selectedOrders.length})`
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
