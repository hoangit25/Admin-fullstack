import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { orderService } from "../services/order.service";
import type {
  GetOrdersParams,
  OrderStatus,
  PaymentStatus,
} from "../types/order.type";

export const orderQueryKeys = {
  all: ["orders"] as const,
  lists: () => [...orderQueryKeys.all, "list"] as const,
  list: (params: GetOrdersParams) => [...orderQueryKeys.lists(), params] as const,
  stats: (params?: { startDate?: string; endDate?: string }) =>
    [...orderQueryKeys.all, "stats", params] as const,
  details: () => [...orderQueryKeys.all, "detail"] as const,
  detail: (id: string) => [...orderQueryKeys.details(), id] as const,
};

// 1. Hook lấy danh sách đơn hàng có phân trang & bộ lọc
export function useOrdersQuery(params: GetOrdersParams = {}) {
  return useQuery({
    queryKey: orderQueryKeys.list(params),
    queryFn: () => orderService.getOrders(params),
    placeholderData: (previousData) => previousData, // Giữ dữ liệu cũ khi đổi trang (tránh giật UI)
  });
}

// 2. Hook lấy thống kê tổng quan đơn hàng & doanh thu
export function useOrderStatsQuery(params?: { startDate?: string; endDate?: string }) {
  return useQuery({
    queryKey: orderQueryKeys.stats(params),
    queryFn: () => orderService.getOrderStats(params),
    staleTime: 1000 * 60 * 2, // Cache 2 phút
  });
}

// 3. Hook lấy chi tiết một đơn hàng theo ID
export function useOrderDetailQuery(id?: string) {
  return useQuery({
    queryKey: orderQueryKeys.detail(id || ""),
    queryFn: () => orderService.getOrderById(id!),
    enabled: !!id,
  });
}

// 4. Mutation Cập nhật trạng thái đơn hàng (PENDING -> CONFIRMED -> SHIPPING -> DELIVERED / CANCELLED)
export function useUpdateOrderStatusMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      status,
      note,
    }: {
      id: string;
      status: OrderStatus;
      note?: string;
    }) => orderService.updateOrderStatus(id, status, note),
    onSuccess: () => {
      // Invalidate toàn bộ cache orders & stats để đồng bộ giao diện tức thì
      queryClient.invalidateQueries({ queryKey: orderQueryKeys.all });
    },
  });
}

// 5. Mutation Cập nhật trạng thái thanh toán (PAID / PENDING / REFUNDED)
export function useUpdatePaymentStatusMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      paymentStatus,
      note,
    }: {
      id: string;
      paymentStatus: PaymentStatus;
      note?: string;
    }) => orderService.updatePaymentStatus(id, paymentStatus, note),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderQueryKeys.all });
    },
  });
}

// 6. Mutation Xóa đơn hàng
export function useDeleteOrderMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => orderService.deleteOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderQueryKeys.all });
    },
  });
}
