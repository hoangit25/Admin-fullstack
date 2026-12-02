export type TrafficSource = 'DIRECT' | 'GOOGLE' | 'FACEBOOK' | 'OTHER';

export type TimeRangePreset = '7_days' | '30_days' | '90_days' | 'custom';

export interface DashboardFilterParams {
  preset?: TimeRangePreset;
  startDate?: string;
  endDate?: string;
}

export interface UnifiedDailyTimelineItem {
  date: string; // YYYY-MM-DD
  visits: number;
  totalOrders: number;
  successfulOrders: number;
  revenue: number;
  newUsers: number;
}

export interface DashboardSummary {
  totalVisits: number;
  totalOrders: number;
  totalSuccessfulOrders: number;
  totalRevenue: number;
  totalNewUsers: number;
  cumulativeUsers: number;
}

export interface TrafficSourceDistribution {
  source: TrafficSource;
  count: number;
  percentage: number;
}

export interface DashboardStatisticsData {
  dateRange: {
    startDate: string;
    endDate: string;
    preset: string;
    daysCount: number;
  };
  summary: DashboardSummary;
  timeline: UnifiedDailyTimelineItem[];
  trafficSources: TrafficSourceDistribution[];
}
