import api, { unwrap } from './api';
import { toDateInputValue } from '../utils/dateRanges';
import type {
  ActivityItem,
  AppUser,
  DashboardOverview,
  RegistrationsRangeResponse,
} from '../types';

export interface RegistrationsRangeParams {
  /** ISO datetime, inclusive. */
  from: string;
  /** ISO datetime, inclusive. */
  to: string;
}

/** Shape returned by `GET /admin/dashboard/stats` (and socket `admin:stats`). */
interface BackendDashboardStats {
  totalUsers?: number;
  registrationsToday?: number;
  registrationsThisWeek?: number;
  registrationsThisMonth?: number;
  activeUsers?: number;
  reportedUsers?: number;
  blockedUsers?: number;
  openTickets?: number;
  // Portal-shaped aliases (in case a future backend version already matches).
  usersToday?: number;
  usersThisWeek?: number;
  usersThisMonth?: number;
  onlineUsers?: number;
  totalReports?: number;
  growthRate?: number;
}

interface BackendUserRow {
  id: string;
  name?: string;
  phone?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
  avatar?: string | null;
  about?: string | null;
  isActive?: boolean;
  isBlocked?: boolean;
  isOnline?: boolean;
  lastSeenAt?: string | null;
  lastSeen?: string | null;
  createdAt?: string | null;
}

interface BackendUsersList {
  users?: BackendUserRow[];
  pagination?: { page?: number; limit?: number; total?: number };
  data?: BackendUserRow[];
  total?: number;
}

interface BackendGrowthPoint {
  date: string;
  count: number;
}

interface BackendUserGrowth {
  days?: number;
  points?: BackendGrowthPoint[];
}

interface BackendActivityPoint {
  date: string;
  messages?: number;
  calls?: number;
  registrations?: number;
}

/**
 * Maps live backend stats (REST or socket) into the portal's DashboardOverview.
 * Safe to call with partial payloads from `admin:stats` pushes.
 */
export function mapStatsToOverview(
  stats: BackendDashboardStats | Partial<DashboardOverview> | null | undefined,
): DashboardOverview {
  const s = (stats ?? {}) as BackendDashboardStats & Partial<DashboardOverview>;
  return {
    totalUsers: Number(s.totalUsers ?? 0),
    activeUsers: Number(s.activeUsers ?? 0),
    // Backend "activeUsers" is a 5-minute presence window — use as online now.
    onlineUsers: Number(s.onlineUsers ?? s.activeUsers ?? 0),
    usersToday: Number(s.usersToday ?? s.registrationsToday ?? 0),
    usersThisWeek: Number(s.usersThisWeek ?? s.registrationsThisWeek ?? 0),
    usersThisMonth: Number(s.usersThisMonth ?? s.registrationsThisMonth ?? 0),
    totalReports: Number(s.totalReports ?? s.openTickets ?? 0),
    reportedUsers: Number(s.reportedUsers ?? 0),
    blockedUsers: Number(s.blockedUsers ?? 0),
    growthRate: s.growthRate,
  };
}

function mapBackendUser(row: BackendUserRow): AppUser {
  const blocked = !!row.isBlocked;
  const active = row.isActive !== false;
  return {
    id: row.id,
    name: row.name || 'Unknown',
    phone: row.phone || '',
    email: row.email || undefined,
    avatar: row.avatarUrl || row.avatar || undefined,
    status: blocked ? 'blocked' : active ? 'active' : 'pending',
    isOnline: !!row.isOnline,
    lastSeen: row.lastSeenAt || row.lastSeen || undefined,
    createdAt: row.createdAt || new Date().toISOString(),
    bio: row.about || undefined,
  };
}

function daysBetweenInclusive(fromIso: string, toIso: string): number {
  const from = new Date(fromIso).getTime();
  const to = new Date(toIso).getTime();
  if (Number.isNaN(from) || Number.isNaN(to) || to < from) return 1;
  return Math.max(1, Math.ceil((to - from) / 86_400_000) + 1);
}

function daysSince(fromIso: string): number {
  const from = new Date(fromIso).getTime();
  if (Number.isNaN(from)) return 30;
  return Math.max(1, Math.ceil((Date.now() - from) / 86_400_000) + 1);
}

function activityItemsFromDailyPoints(
  points: BackendActivityPoint[],
  limit: number,
): ActivityItem[] {
  const items: ActivityItem[] = [];
  // Newest days first so the feed reads chronologically downward.
  const ordered = [...points].reverse();
  for (const point of ordered) {
    const dateIso = `${point.date}T12:00:00.000Z`;
    if (point.registrations) {
      items.push({
        id: `reg-${point.date}`,
        type: 'user_registered',
        message: `${point.registrations} new registration${point.registrations === 1 ? '' : 's'}`,
        createdAt: dateIso,
      });
    }
    if (point.messages) {
      items.push({
        id: `msg-${point.date}`,
        type: 'message_sent',
        message: `${point.messages} message${point.messages === 1 ? '' : 's'} sent`,
        createdAt: dateIso,
      });
    }
    if (point.calls) {
      items.push({
        id: `call-${point.date}`,
        type: 'call_started',
        message: `${point.calls} call${point.calls === 1 ? '' : 's'}`,
        createdAt: dateIso,
      });
    }
    if (items.length >= limit) break;
  }
  return items.slice(0, limit);
}

/**
 * Dashboard data service.
 *
 * Adapts the live Core-Backend admin routes into the shapes the Super Admin
 * portal UI expects. Existing backend contracts are left unchanged.
 *
 * Backend endpoints used:
 *   GET /admin/dashboard/stats
 *   GET /admin/dashboard/activity?days=
 *   GET /admin/users?page=&limit=
 *   GET /admin/analytics/user-growth?days=
 */
export const dashboardService = {
  overview: async (): Promise<DashboardOverview> => {
    const stats = await unwrap<BackendDashboardStats>(api.get('/admin/dashboard/stats'));
    return mapStatsToOverview(stats);
  },

  recentActivity: async (limit = 20): Promise<ActivityItem[]> => {
    try {
      const payload = await unwrap<
        ActivityItem[] | { points?: BackendActivityPoint[] } | BackendActivityPoint[]
      >(api.get('/admin/dashboard/activity', { params: { days: Math.min(90, Math.max(1, limit)) } }));

      if (Array.isArray(payload)) {
        // Already an event feed, or a raw points array.
        if (payload.length === 0) return [];
        const first = payload[0] as ActivityItem | BackendActivityPoint;
        if (first && 'message' in first && 'type' in first) {
          return (payload as ActivityItem[]).slice(0, limit);
        }
        return activityItemsFromDailyPoints(payload as BackendActivityPoint[], limit);
      }

      if (payload && typeof payload === 'object' && Array.isArray(payload.points)) {
        return activityItemsFromDailyPoints(payload.points, limit);
      }

      return [];
    } catch {
      return [];
    }
  },

  recentUsers: async (limit = 10): Promise<AppUser[]> => {
    const res = await unwrap<BackendUsersList | AppUser[]>(
      api.get('/admin/users', { params: { page: 1, limit } }),
    );
    if (Array.isArray(res)) return res;
    const rows = res.users ?? res.data ?? [];
    return rows.map(mapBackendUser);
  },

  /**
   * Count + daily breakdown of new registrations between `from` and `to`
   * (both inclusive ISO datetimes). Built from `/admin/analytics/user-growth`
   * since the portal's `/admin/analytics/registrations` route is not present.
   */
  registrationsRange: async (
    params: RegistrationsRangeParams,
  ): Promise<RegistrationsRangeResponse> => {
    const fromKey = toDateInputValue(params.from);
    const toKey = toDateInputValue(params.to);
    const windowDays = Math.min(
      365,
      Math.max(daysBetweenInclusive(params.from, params.to), daysSince(params.from)),
    );

    const growth = await unwrap<BackendUserGrowth | BackendGrowthPoint[]>(
      api.get('/admin/analytics/user-growth', { params: { days: windowDays } }),
    );

    const points: BackendGrowthPoint[] = Array.isArray(growth)
      ? growth
      : growth?.points ?? [];

    const daily = points
      .filter((p) => p.date >= fromKey && p.date <= toKey)
      .map((p) => ({ date: p.date, value: Number(p.count) || 0 }));

    const total = daily.reduce((sum, p) => sum + p.value, 0);
    return { total, daily };
  },
};

export default dashboardService;
