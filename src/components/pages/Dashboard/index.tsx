import { useMemo, useState } from 'react';
import {
  ChartLine,
  ShoppingCart,
  DollarSign,
  Users,
  AlertCircle,
} from 'lucide-react';

import StatCard from '../../commons/starcarf';
import { useDashboardStatisticsQuery } from '../../../hooks/useStatistics';
import type { TimeRangePreset, TrafficSource } from '../../../types/statistics.type';
import { TimeRangeFilter } from './components/TimeRangeFilter';
import { TrafficChart } from './components/TrafficChart';
import { OrderTrendChart } from './components/OrderTrendChart';
import { UserRegistrationChart } from './components/UserRegistrationChart';

const formatCurrency = (amount: number = 0): string => {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount);
};

const SOURCE_META: Record<
  TrafficSource,
  { label: string; colorClass: string; hex: string }
> = {
  GOOGLE: { label: 'Tìm kiếm (Google)', colorClass: 'bg-blue-500', hex: '#3b82f6' },
  FACEBOOK: { label: 'Mạng xã hội (Facebook)', colorClass: 'bg-blue-400', hex: '#60a5fa' },
  DIRECT: { label: 'Trực tiếp', colorClass: 'bg-emerald-400', hex: '#34d399' },
  OTHER: { label: 'Khác', colorClass: 'bg-orange-400', hex: '#fb923c' },
};

export default function Dashboard() {
  const [preset, setPreset] = useState<TimeRangePreset>('30_days');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  const queryParams = useMemo(() => {
    if (preset === 'custom' && startDate && endDate && startDate <= endDate) {
      return { preset, startDate, endDate };
    }
    return { preset: preset === 'custom' ? '30_days' : preset };
  }, [preset, startDate, endDate]);

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useDashboardStatisticsQuery(queryParams);

  const handlePresetChange = (newPreset: TimeRangePreset) => {
    setPreset(newPreset);
    if (newPreset === 'custom' && (!startDate || !endDate) && data?.dateRange) {
      setStartDate(data.dateRange.startDate);
      setEndDate(data.dateRange.endDate);
    }
  };

  const handleCustomDateChange = (newStart: string, newEnd: string) => {
    setStartDate(newStart);
    setEndDate(newEnd);
  };

  const summary = data?.summary;
  const timeline = data?.timeline ?? [];
  const trafficSources = data?.trafficSources ?? [];

  const statistics = [
    {
      icon: ChartLine,
      color: 'bg-blue-500',
      value: isLoading && !data ? '...' : (summary?.totalVisits ?? 0).toLocaleString('vi-VN'),
      label: 'Lượt truy cập',
    },
    {
      icon: ShoppingCart,
      color: 'bg-emerald-500',
      value: isLoading && !data ? '...' : (summary?.totalOrders ?? 0).toLocaleString('vi-VN'),
      label: 'Đơn hàng',
    },
    {
      icon: DollarSign,
      color: 'bg-orange-500',
      value: isLoading && !data ? '...' : formatCurrency(summary?.totalRevenue ?? 0),
      label: 'Doanh thu',
    },
    {
      icon: Users,
      color: 'bg-purple-500',
      value: isLoading && !data ? '...' : (summary?.cumulativeUsers ?? 0).toLocaleString('vi-VN'),
      label: 'Khách hàng',
    },
  ];

  const { donutGradient, hasTrafficSources } = useMemo(() => {
    const totalCount = trafficSources.reduce((acc, item) => acc + item.count, 0);
    if (totalCount === 0 || trafficSources.length === 0) {
      return {
        donutGradient: '#e2e8f0 0% 100%',
        hasTrafficSources: false,
      };
    }

    let currentPercent = 0;
    const segments = trafficSources.map((item) => {
      const start = currentPercent;
      const end = Math.min(100, currentPercent + item.percentage);
      currentPercent = end;
      const hex = SOURCE_META[item.source]?.hex ?? '#94a3b8';
      return `${hex} ${start}% ${end}%`;
    });

    if (currentPercent < 100) {
      segments.push(`#e2e8f0 ${currentPercent}% 100%`);
    }

    return {
      donutGradient: segments.join(', '),
      hasTrafficSources: true,
    };
  }, [trafficSources]);

  const isInvalidCustomRange =
    preset === 'custom' && Boolean(startDate && endDate && startDate > endDate);

  return (
    <div className="w-full space-y-6 lg:space-y-8">
      {/* Page Heading & Global Time Filter */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl lg:text-2xl font-bold text-gray-800">
            Tổng quan
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Chào mừng bạn quay trở lại trang quản trị.
            {data?.dateRange && (
              <span className="ml-2 text-xs text-slate-400">
                ({data.dateRange.startDate} → {data.dateRange.endDate})
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-col items-start sm:items-end gap-1.5">
          <TimeRangeFilter
            preset={preset}
            startDate={startDate}
            endDate={endDate}
            onPresetChange={handlePresetChange}
            onCustomDateChange={handleCustomDateChange}
            isLoading={isFetching}
          />
          {isInvalidCustomRange && (
            <span className="text-xs font-medium text-red-500">
              Ngày bắt đầu không được lớn hơn ngày kết thúc
            </span>
          )}
        </div>
      </div>

      {/* Global Error Banner (if API failed and no cached data) */}
      {isError && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="shrink-0" />
            <span>
              Không thể tải dữ liệu thống kê từ máy chủ
              {error instanceof Error && error.message ? `: ${error.message}` : '.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="rounded-lg bg-red-100 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-200 transition"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Summary Stat Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 lg:gap-6">
        {statistics.map((item) => (
          <StatCard key={item.label} {...item} />
        ))}
      </section>

      {/* Row 1: Traffic Line Chart (2 cols) + Traffic Sources Donut (1 col) */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        <div className="lg:col-span-2">
          <TrafficChart
            data={timeline}
            totalVisits={summary?.totalVisits ?? 0}
            isLoading={isLoading && !data}
            isError={isError}
            onRetry={() => refetch()}
          />
        </div>

        {/* Traffic Sources */}
        <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-xs border border-slate-100 min-h-[320px] flex flex-col">
          <div className="mb-6">
            <h2 className="text-base font-bold text-slate-800">
              Nguồn truy cập
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Phân bổ nguồn khách truy cập
            </p>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center">
            {/* Donut Chart */}
            <div
              className="relative w-32 h-32 md:w-40 md:h-40 rounded-full flex items-center justify-center mb-8 shrink-0"
              style={{
                background: `conic-gradient(${donutGradient})`,
              }}
            >
              <div className="absolute inset-[12px] rounded-full bg-white flex items-center justify-center">
                <div className="text-center">
                  <p className="text-xs text-gray-400">Tổng cộng</p>
                  <p className="text-xl font-bold text-gray-800">
                    {hasTrafficSources ? '100%' : '0%'}
                  </p>
                </div>
              </div>
            </div>

            {/* Legend */}
            <div className="w-full space-y-3.5">
              {(Object.keys(SOURCE_META) as TrafficSource[]).map((sourceKey) => {
                const meta = SOURCE_META[sourceKey];
                const found = trafficSources.find((s) => s.source === sourceKey);
                const percent = found?.percentage ?? 0;

                return (
                  <div
                    key={sourceKey}
                    className="flex items-center justify-between text-xs sm:text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <span className={`w-3 h-3 rounded-full ${meta.colorClass}`} />
                      <span className="text-gray-600">{meta.label}</span>
                    </div>
                    <span className="font-semibold text-gray-800">{percent}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Row 2: Order Trend Chart + User Registration Chart */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
        <OrderTrendChart
          data={timeline}
          totalOrders={summary?.totalOrders ?? 0}
          totalSuccessfulOrders={summary?.totalSuccessfulOrders ?? 0}
          totalRevenue={summary?.totalRevenue ?? 0}
          isLoading={isLoading && !data}
          isError={isError}
          onRetry={() => refetch()}
        />

        <UserRegistrationChart
          data={timeline}
          totalNewUsers={summary?.totalNewUsers ?? 0}
          cumulativeUsers={summary?.cumulativeUsers ?? 0}
          isLoading={isLoading && !data}
          isError={isError}
          onRetry={() => refetch()}
        />
      </section>
    </div>
  );
}
