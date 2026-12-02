import { useQuery } from '@tanstack/react-query';
import { statisticsService } from '../services/statistics.service';
import type { DashboardFilterParams, DashboardStatisticsData } from '../types/statistics.type';

export const statisticsQueryKeys = {
  all: ['statistics'] as const,
  dashboard: (params?: DashboardFilterParams) =>
    [...statisticsQueryKeys.all, 'dashboard', params] as const,
};

export function useDashboardStatisticsQuery(params?: DashboardFilterParams) {
  return useQuery<DashboardStatisticsData>({
    queryKey: statisticsQueryKeys.dashboard(params),
    queryFn: () => statisticsService.getDashboardStatistics(params),
    staleTime: 1000 * 60 * 2, // 2 phút
    placeholderData: (prev) => prev,
  });
}
