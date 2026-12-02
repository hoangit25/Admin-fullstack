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
import { ChartLine, Eye, AlertCircle, Loader2 } from 'lucide-react';
import type { UnifiedDailyTimelineItem } from '../../../../types/statistics.type';

interface TrafficChartProps {
  data: UnifiedDailyTimelineItem[];
  totalVisits: number;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

// Format ngày YYYY-MM-DD sang DD/MM
const formatDateLabel = (dateStr: string): string => {
  if (!dateStr || dateStr.length < 10) return dateStr;
  const parts = dateStr.split('-');
  return `${parts[2]}/${parts[1]}`;
};

export const TrafficChart: React.FC<TrafficChartProps> = ({
  data,
  totalVisits,
  isLoading = false,
  isError = false,
  onRetry,
}) => {
  const hasData = data && data.length > 0;
  const maxVisits = hasData ? Math.max(...data.map((d) => d.visits), 5) : 10;

  return (
    <div className="flex flex-col rounded-2xl border border-slate-100 bg-white p-4 sm:p-6 shadow-xs transition hover:shadow-sm">
      {/* Chart Header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <ChartLine size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800">Lượt truy cập website</h3>
            <p className="text-xs text-slate-400">Theo dõi lưu lượng truy cập theo thời gian</p>
          </div>
        </div>

        {/* Total Summary Badge */}
        <div className="flex items-center gap-1.5 rounded-lg border border-blue-100 bg-blue-50/60 px-3 py-1.5 text-xs font-semibold text-blue-700">
          <Eye size={14} />
          <span>Tổng: <b>{totalVisits.toLocaleString('vi-VN')}</b> lượt</span>
        </div>
      </div>

      {/* Chart Canvas / States */}
      <div className="relative min-h-[280px] w-full flex-1">
        {isLoading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-400">
            <Loader2 size={24} className="animate-spin text-blue-500" />
            <span className="text-xs">Đang tải dữ liệu lượt truy cập...</span>
          </div>
        ) : isError ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-red-500">
            <AlertCircle size={28} />
            <span className="text-xs font-medium">Không thể tải dữ liệu lượt truy cập</span>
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
            <Eye size={28} className="text-slate-300" />
            <span className="text-xs">Chưa có dữ liệu truy cập trong khoảng thời gian này</span>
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
                domain={[0, Math.ceil(maxVisits * 1.15)]}
                tick={{ fontSize: 11, fill: '#94a3b8' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    const item = payload[0].payload as UnifiedDailyTimelineItem;
                    return (
                      <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-lg text-xs">
                        <p className="font-semibold text-slate-500 mb-1">
                          Ngày {formatDateLabel(String(label ?? ''))} ({label})
                        </p>
                        <p className="font-bold text-blue-600 text-sm">
                          {item.visits.toLocaleString('vi-VN')} <span className="font-normal text-xs text-slate-400">lượt truy cập</span>
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Line
                type="monotone"
                dataKey="visits"
                name="Lượt truy cập"
                stroke="#3B82F6"
                strokeWidth={2.5}
                dot={{ r: 3, fill: '#3B82F6', strokeWidth: 1.5, stroke: '#ffffff' }}
                activeDot={{ r: 6, fill: '#2563EB', stroke: '#ffffff', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};
