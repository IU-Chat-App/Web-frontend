import type { ActivityItem, AppUser, DashboardOverview, Paginated } from '../types';

/** Raw stats payload from `GET /admin/dashboard/stats` or socket `admin:stats`. */
export interface BackendDashboardStats {
  totalUsers?: number;
  registrationsToday?: number;
  registrationsThisWeek?: number;
  registrationsThisMonth?: number;
  activeUsers?: number;
  reportedUsers?: number;
  blockedUsers?: number;
  openTickets?: number;
  totalGroups?: number;
  messagesToday?: number;
  totalCalls?: number;
  // Legacy / alternate field names the portal may already use.
  usersToday?: number;
  usersThisWeek?: number;
  usersThisMonth?: number;
  onlineUsers?: number;
  totalReports?: number;
  growthRate?: number | string;
}

export function normalizeDashboardOverview(
  raw: BackendDashboardStats | DashboardOverview | null | undefined,
  onlineUsers?: number,
): DashboardOverview {
  const src = (raw ?? {}) as BackendDashboardStats & DashboardOverview;
  const usersToday = src.usersToday ?? src.registrationsToday ?? 0;
  const usersThisWeek = src.usersThisWeek ?? src.registrationsThisWeek ?? 0;
  const usersThisMonth = src.usersThisMonth ?? src.registrationsThisMonth ?? 0;
  const totalUsers = src.totalUsers ?? 0;
  const activeUsers = src.activeUsers ?? 0;

  let growthRate: number | undefined;
  const rawGrowth = (src as BackendDashboardStats).growthRate;
  if (typeof rawGrowth === 'number' && Number.isFinite(rawGrowth)) {
    growthRate = rawGrowth;
  } else if (typeof rawGrowth === 'string') {
    const parsed = Number(String(rawGrowth).trim());
    if (Number.isFinite(parsed)) growthRate = parsed;
  } else if (usersThisMonth > 0 && totalUsers > 0) {
    growthRate = Number(((usersThisMonth / totalUsers) * 100).toFixed(1));
  }

  return {
    totalUsers,
    activeUsers,
    onlineUsers: onlineUsers ?? src.onlineUsers ?? activeUsers,
    usersToday,
    usersThisWeek,
    usersThisMonth,
    totalReports: src.totalReports ?? src.openTickets ?? src.reportedUsers ?? 0,
    reportedUsers: src.reportedUsers ?? 0,
    blockedUsers: src.blockedUsers ?? 0,
    growthRate,
  };
}

/** Map backend user rows (`display_name`, `is_blocked`, …) to portal `AppUser`. */
export function normalizeAppUser(raw: Record<string, unknown>): AppUser {
  const isBlocked = Boolean(raw.isBlocked ?? raw.is_blocked);
  const statusRaw = raw.status as string | undefined;
  let status: AppUser['status'] = 'active';
  if (isBlocked || statusRaw === 'blocked') status = 'blocked';
  else if (statusRaw === 'pending') status = 'pending';

  return {
    id: String(raw.id ?? ''),
    name: String(raw.name ?? raw.display_name ?? raw.displayName ?? 'Unknown'),
    username: raw.username ? String(raw.username) : undefined,
    phone: String(raw.phone ?? raw.phone_number ?? raw.phoneNumber ?? '—'),
    email: raw.email ? String(raw.email) : undefined,
    avatar: raw.avatar ? String(raw.avatar) : raw.avatarUrl ? String(raw.avatarUrl) : undefined,
    status,
    isOnline: Boolean(raw.isOnline ?? raw.is_online),
    lastSeen: raw.lastSeen ? String(raw.lastSeen) : raw.lastSeenAt ? String(raw.lastSeenAt) : undefined,
    createdAt: String(raw.createdAt ?? raw.created_at ?? new Date().toISOString()),
    country: raw.country ? String(raw.country) : undefined,
    bio: raw.about ? String(raw.about) : raw.bio ? String(raw.bio) : undefined,
    totalMessages: typeof raw.totalMessages === 'number' ? raw.totalMessages : undefined,
    totalCalls: typeof raw.totalCalls === 'number' ? raw.totalCalls : undefined,
  };
}

export function extractUsers(payload: unknown): Record<string, unknown>[] {
  if (!payload || typeof payload !== 'object') return [];
  const obj = payload as Record<string, unknown>;
  if (Array.isArray(obj.users)) return obj.users as Record<string, unknown>[];
  if (Array.isArray(obj.data)) return obj.data as Record<string, unknown>[];
  if (Array.isArray(payload)) return payload as Record<string, unknown>[];
  return [];
}

export function normalizeUserList(payload: unknown): Paginated<AppUser> {
  const users = extractUsers(payload).map(normalizeAppUser);
  const obj = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
  const pagination = (obj.pagination ?? {}) as Record<string, unknown>;

  const page = Number(pagination.page ?? obj.page ?? 1);
  const pageSize = Number(
    pagination.limit ?? pagination.pageSize ?? obj.pageSize ?? (users.length || 20),
  );
  const total = Number(pagination.total ?? obj.total ?? users.length);

  return {
    data: users,
    total: Number.isFinite(total) ? total : users.length,
    page: Number.isFinite(page) ? page : 1,
    pageSize: Number.isFinite(pageSize) ? pageSize : 20,
  };
}

export function registrationsToActivity(users: AppUser[], limit: number): ActivityItem[] {
  return users.slice(0, limit).map((u) => ({
    id: `reg_${u.id}`,
    type: 'user_registered' as const,
    message: 'joined IU Chat',
    userName: u.name,
    userId: u.id,
    createdAt: u.createdAt,
  }));
}
