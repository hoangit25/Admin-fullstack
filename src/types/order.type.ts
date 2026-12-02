export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPING'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'RETURNED';

export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export type PaymentMethod = 'COD' | 'VNPAY';

export interface OrderItem {
  _id?: string;
  productId: string | {
    _id: string;
    name: string;
    images?: string[];
    price?: number;
    slug?: string;
  };
  variantId?: string | null;
  sku?: string;
  name: string;
  image?: string;
  price: number;
  originalPrice?: number;
  quantity: number;
  subtotal: number;
  attributes?: Record<string, any>;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  email?: string;
  address: string;
  city: string;
  district?: string;
  ward?: string;
  postalCode?: string;
  note?: string;
}

export interface OrderPricing {
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  totalAmount: number;
}

export interface OrderStatusHistory {
  status: OrderStatus;
  changedAt: string;
  changedBy?: string | {
    _id: string;
    fullName?: string;
    email?: string;
  };
  note?: string;
}

export interface Order {
  _id: string;
  orderCode: string;
  userId?: string | {
    _id: string;
    fullName?: string;
    email?: string;
    phone?: string;
    avatar?: string;
  } | null;
  guestId?: string | null;
  items: OrderItem[];
  shippingAddress: ShippingAddress;
  pricing: OrderPricing;
  appliedCoupon?: {
    code: string;
    discountType: string;
    discountValue: number;
    discountAmount: number;
  } | null;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  statusHistory: OrderStatusHistory[];
  cancelReason?: string;
  cancelledAt?: string | null;
  paidAt?: string | null;
  deliveredAt?: string | null;
  trackingNumber?: string;
  transactionNo?: string;
  bankCode?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderPaginationMeta {
  totalItems: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface TopCustomer {
  _id: string;
  fullName: string;
  phone: string;
  email?: string;
  orderCount: number;
  totalSpent: number;
}

export interface OrderStats {
  totalOrders: number;
  totalRevenue: number;
  pendingOrders: number;
  confirmedOrders: number;
  processingOrders: number;
  shippingOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  paidOrders: number;
  unpaidOrders: number;
  // Chỉ số thống kê từ dữ liệu người dùng
  totalCustomers: number;
  repeatCustomers: number;
  repeatRate: number;
  averageOrderValue: number;
  memberOrders: number;
  guestOrders: number;
  topCustomers: TopCustomer[];
}

export interface GetOrdersParams {
  page?: number;
  limit?: number;
  orderStatus?: string;
  paymentStatus?: string;
  paymentMethod?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  startDate?: string;
  endDate?: string;
}
