import React from 'react';
import { Calendar, ChevronDown } from 'lucide-react';
import type { TimeRangePreset } from '../../../../types/statistics.type';

interface TimeRangeFilterProps {
  preset: TimeRangePreset;
  startDate: string;
  endDate: string;
  onPresetChange: (preset: TimeRangePreset) => void;
  onCustomDateChange: (start: string, end: string) => void;
  isLoading?: boolean;
}

export const TimeRangeFilter: React.FC<TimeRangeFilterProps> = ({
  preset,
  startDate,
  endDate,
  onPresetChange,
  onCustomDateChange,
  isLoading = false,
}) => {
  return (
    <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
      {/* Preset Selector */}
      <div className="relative inline-flex items-center">
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 shadow-2xs transition hover:border-slate-300">
          <Calendar size={15} className="text-indigo-600 shrink-0" />
          <select
            value={preset}
            disabled={isLoading}
            onChange={(e) => onPresetChange(e.target.value as TimeRangePreset)}
            className="cursor-pointer bg-transparent font-semibold text-slate-800 outline-none pr-5 disabled:opacity-50"
          >
            <option value="7_days">7 ngày qua</option>
            <option value="30_days">30 ngày qua</option>
            <option value="90_days">90 ngày qua</option>
            <option value="custom">Tùy chọn khoảng ngày</option>
          </select>
          <ChevronDown size={14} className="pointer-events-none absolute right-3 text-slate-400" />
        </div>
      </div>

      {/* Custom Date Inputs */}
      {preset === 'custom' && (
        <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 shadow-2xs animate-fadeIn">
          <span className="text-slate-400 font-medium">Từ</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => onCustomDateChange(e.target.value, endDate)}
            className="cursor-pointer bg-transparent font-semibold text-slate-800 outline-none"
          />
          <span className="text-slate-400 font-medium">Đến</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => onCustomDateChange(startDate, e.target.value)}
            className="cursor-pointer bg-transparent font-semibold text-slate-800 outline-none"
          />
        </div>
      )}
    </div>
  );
};
