import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { ShoppingCart, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import type { UnifiedDailyTimelineItem } from '../../../../types/statistics.type';

interface OrderTrendChartProps {
  data: UnifiedDailyTimelineItem[];
  totalOrders: number;
  totalSuccessfulOrders: number;
  totalRevenue: number;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

const formatDateLabel = (dateStr: string): string => {
  if (!dateStr || dateStr.length < 10) return dateStr;
  const parts = dateStr.split('-');
  return `${parts[2]}/${parts[1]}`;
};

const formatCurrency = (amount: number = 0): string => {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount);
};

export const OrderTrendChart: React.FC<OrderTrendChartProps> = ({
  data,
  totalOrders,
  totalSuccessfulOrders,
  totalRevenue,
  isLoading = false,
  isError = false,
  onRetry,
}) => {
  const hasData = data && data.length > 0;
  const maxOrders = hasData ? Math.max(...data.map((d) => d.totalOrders), 5) : 10;

  return (
    <div className="flex flex-col rounded-2xl border border-slate-100 bg-white p-4 sm:p-6 shadow-xs transition hover:shadow-sm">
      {/* Chart Header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <ShoppingCart size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800">Lượt mua hàng & Đơn phát sinh</h3>
            <p className="text-xs text-slate-400">Số lượng đơn hàng được tạo và đơn thành công</p>
          </div>
        </div>

        {/* Legend & Summary Badges */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-emerald-100 bg-emerald-50/60 px-3 py-1.5 text-xs font-semibold text-emerald-700">
            <CheckCircle2 size={13} />
            <span>Thành công: <b>{totalSuccessfulOrders}</b>/{totalOrders} đơn</span>
          </div>
          <div className="hidden sm:inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600">
            <span>Doanh thu: <b>{formatCurrency(totalRevenue)}</b></span>
          </div>
        </div>
      </div>

      {/* Chart Canvas / States */}
      <div className="relative min-h-[280px] w-full flex-1">
        {isLoading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-400">
            <Loader2 size={24} className="animate-spin text-emerald-500" />
            <span className="text-xs">Đang tải dữ liệu đơn hàng...</span>
          </div>
        ) : isError ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-red-500">
            <AlertCircle size={28} />
            <span className="text-xs font-medium">Không thể tải dữ liệu đơn hàng</span>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100"
              >
                Thử lại
              </button>
            )}
          </div>
        ) : !hasData ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-400">
            <ShoppingCart size={28} className="text-slate-300" />
            <span className="text-xs">Chưa có dữ liệu đơn hàng trong khoảng thời gian này</span>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis
                dataKey="date"
                tickFormatter={formatDateLabel}
                tick={{ fontSize: 11, fill: '#94a3b8' }}
                axisLine={{ stroke: '#e2e8f0' }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                domain={[0, Math.ceil(maxOrders * 1.2)]}
                tick={{ fontSize: 11, fill: '#94a3b8' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    const item = payload[0].payload as UnifiedDailyTimelineItem;
                    return (
                      <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-lg text-xs space-y-1.5">
                        <p className="font-semibold text-slate-500">
                          Ngày {formatDateLabel(String(label ?? ''))} ({label})
                        </p>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-emerald-700 font-medium">Đơn tạo:</span>
                          <b className="text-emerald-600">{item.totalOrders} đơn</b>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-teal-700 font-medium">Đơn thành công:</span>
                          <b className="text-teal-600">{item.successfulOrders} đơn</b>
                        </div>
                        {item.revenue > 0 && (
                          <div className="border-t border-slate-100 pt-1 text-[11px] text-slate-500">
                            Doanh thu: <b className="text-slate-800">{formatCurrency(item.revenue)}</b>
                          </div>
                        )}
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Line
                type="monotone"
                dataKey="totalOrders"
                name="Tổng đơn phát sinh"
                stroke="#10B981"
                strokeWidth={2.5}
                dot={{ r: 3, fill: '#10B981', strokeWidth: 1.5, stroke: '#ffffff' }}
                activeDot={{ r: 6, fill: '#059669', stroke: '#ffffff', strokeWidth: 2 }}
              />
              <Line
                type="monotone"
                dataKey="successfulOrders"
                name="Đơn thành công"
                stroke="#047857"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={{ r: 2.5, fill: '#047857' }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};
