import { api } from "../utils/api";
import type {
  Order,
  OrderStats,
  OrderPaginationMeta,
  GetOrdersParams,
  OrderStatus,
  PaymentStatus,
} from "../types/order.type";

export interface GetOrdersResponse {
  orders: Order[];
  meta: OrderPaginationMeta;
}

export const orderService = {
  getOrders: async (params?: GetOrdersParams): Promise<GetOrdersResponse> => {
    const res = await api.get<Order[]>("/orders", params);
    const data = res?.data || (res as any);
    const meta = res?.meta;
    return {
      orders: Array.isArray(data) ? data : [],
      meta: meta || {
        totalItems: Array.isArray(data) ? data.length : 0,
        page: params?.page || 1,
        limit: params?.limit || 10,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  },

  getOrderStats: async (params?: { startDate?: string; endDate?: string }): Promise<OrderStats> => {
    try {
      const res = await api.get<OrderStats>("/orders/stats", params);
      const data = res?.data || (res as any);
      return {
        totalOrders: data?.totalOrders || 0,
        totalRevenue: data?.totalRevenue || 0,
        pendingOrders: data?.pendingOrders || 0,
        confirmedOrders: data?.confirmedOrders || 0,
        processingOrders: data?.processingOrders || 0,
        shippingOrders: data?.shippingOrders || 0,
        deliveredOrders: data?.deliveredOrders || 0,
        cancelledOrders: data?.cancelledOrders || 0,
        paidOrders: data?.paidOrders || 0,
        unpaidOrders: data?.unpaidOrders || 0,
        totalCustomers: data?.totalCustomers || 0,
        repeatCustomers: data?.repeatCustomers || 0,
        repeatRate: data?.repeatRate || 0,
        averageOrderValue: data?.averageOrderValue || 0,
        memberOrders: data?.memberOrders || 0,
        guestOrders: data?.guestOrders || 0,
        topCustomers: Array.isArray(data?.topCustomers) ? data.topCustomers : [],
      };
    } catch {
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
  },

  getOrderById: async (id: string): Promise<Order> => {
    const res = await api.get<Order>(`/orders/${id}`);
    return res.data;
  },

  updateOrderStatus: async (
    id: string,
    status: OrderStatus,
    note?: string
  ): Promise<Order> => {
    const res = await api.patch<Order>(`/orders/${id}/status`, {
      status,
      note,
    });
    return res.data;
  },

  updatePaymentStatus: async (
    id: string,
    paymentStatus: PaymentStatus,
    note?: string
  ): Promise<Order> => {
    const res = await api.patch<Order>(`/orders/${id}/payment-status`, {
      paymentStatus,
      note,
    });
    return res.data;
  },

  deleteOrder: async (id: string): Promise<{ id: string }> => {
    const res = await api.delete<{ id: string }>(`/orders/${id}`);
    return res.data;
  },
};
