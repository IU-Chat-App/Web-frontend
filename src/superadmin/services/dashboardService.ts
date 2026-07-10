import api, { unwrap } from './api';
import { toDateInputValue } from '../utils/dateRanges';
import {
  normalizeDashboardOverview,
  normalizeUserList,
  registrationsToActivity,
  type BackendDashboardStats,
} from '../utils/normalizeApi';
import type {
  ActivityItem,
  AppUser,
  DashboardOverview,
  RegistrationsRangeResponse,
  TimeSeriesPoint,
} from '../types';

export interface RegistrationsRangeParams {
  /** ISO datetime, inclusive. */
  from: string;
  /** ISO datetime, inclusive. */
  to: string;
}

function daysBetween(fromIso: string, toIso: string): number {
  const from = new Date(fromIso).getTime();
  const to = new Date(toIso).getTime();
  if (!Number.isFinite(from) || !Number.isFinite(to)) return 30;
  return Math.min(365, Math.max(1, Math.ceil((to - from) / 86_400_000) + 1));
}

/**
 * Dashboard data service aligned with the live backend contract:
 *   GET /admin/dashboard/stats
 *   GET /admin/dashboard/active-users?minutes=
 *   GET /admin/dashboard/user-growth?days=
 *   GET /admin/users?page=&limit=
 */
export const dashboardService = {
  overview: async (): Promise<DashboardOverview> => {
    const [statsResult, activeResult] = await Promise.allSettled([
      unwrap<BackendDashboardStats>(api.get('/admin/dashboard/stats')),
      unwrap<{ count?: number }>(
        api.get('/admin/dashboard/active-users', { params: { minutes: 5 } }),
      ),
    ]);

    const stats =
      statsResult.status === 'fulfilled' ? statsResult.value : ({} as BackendDashboardStats);
    const onlineUsers =
      activeResult.status === 'fulfilled' ? activeResult.value.count : undefined;

    return normalizeDashboardOverview(stats, onlineUsers);
  },

  recentActivity: async (limit = 20): Promise<ActivityItem[]> => {
    try {
      const users = await dashboardService.recentUsers(limit);
      return registrationsToActivity(users, limit);
    } catch {
      return [];
    }
  },

  recentUsers: async (limit = 10): Promise<AppUser[]> => {
    const res = await unwrap<unknown>(
      api.get('/admin/users', { params: { page: 1, limit } }),
    );
    return normalizeUserList(res).data.slice(0, limit);
  },

  registrationsRange: async (params: RegistrationsRangeParams): Promise<RegistrationsRangeResponse> => {
    const days = daysBetween(params.from, params.to);
    const fromDay = toDateInputValue(params.from);
    const toDay = toDateInputValue(params.to);

    const raw = await unwrap<{ points?: { date: string; count: number }[] } | { date: string; count: number }[]>(
      api.get('/admin/dashboard/user-growth', { params: { days } }),
    );

    const points = Array.isArray(raw)
      ? raw
      : Array.isArray(raw.points)
        ? raw.points
        : [];

    const daily: TimeSeriesPoint[] = points
      .map((p) => {
        const day = String(p.date).slice(0, 10);
        return { date: day, value: Number(p.count) || 0 };
      })
      .filter((p) => p.date >= fromDay && p.date <= toDay);

    const total = daily.reduce((sum, p) => sum + p.value, 0);
    return { total, daily };
  },
};

export default dashboardService;
