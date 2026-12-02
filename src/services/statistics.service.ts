import { api } from '../utils/api';
import type {
  DashboardFilterParams,
  DashboardStatisticsData,
} from '../types/statistics.type';

export const statisticsService = {
  /**
   * Lấy dữ liệu thống kê tổng hợp và chuỗi thời gian cho Admin Dashboard
   */
  getDashboardStatistics: async (
    params?: DashboardFilterParams
  ): Promise<DashboardStatisticsData> => {
    const res = await api.get<DashboardStatisticsData>(
      '/statistics/dashboard',
      params
    );
    return res?.data || (res as any);
  },
};
