import type {
  ActivityItem,
  AppUser,
  DashboardOverview,
  Paginated,
  SupportTicket,
  SupportTicketDetail,
  TicketAuthor,
  TicketCategory,
  TicketPriority,
  TicketReply,
  TicketStatus,
} from '../types';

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
  const isActive = raw.isActive ?? raw.is_active;
  const statusRaw = raw.status as string | undefined;
  let status: AppUser['status'] = 'active';
  if (isBlocked || statusRaw === 'blocked') status = 'blocked';
  else if (statusRaw === 'pending' || isActive === false) status = 'pending';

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

const TICKET_STATUSES = new Set<TicketStatus>([
  'open',
  'in_progress',
  'pending_user',
  'resolved',
  'closed',
]);
const TICKET_PRIORITIES = new Set<TicketPriority>(['low', 'medium', 'high', 'urgent']);
const TICKET_CATEGORIES = new Set<TicketCategory>([
  'bug',
  'account',
  'abuse',
  'payment',
  'feature_request',
  'other',
]);

function asTicketStatus(value: unknown): TicketStatus {
  const s = String(value ?? 'open') as TicketStatus;
  return TICKET_STATUSES.has(s) ? s : 'open';
}

function asTicketPriority(value: unknown): TicketPriority {
  const s = String(value ?? 'medium') as TicketPriority;
  return TICKET_PRIORITIES.has(s) ? s : 'medium';
}

function asTicketCategory(value: unknown): TicketCategory {
  const s = String(value ?? 'other') as TicketCategory;
  return TICKET_CATEGORIES.has(s) ? s : 'other';
}

function normalizeTicketAuthor(
  raw: Record<string, unknown> | null | undefined,
  fallbackRole: TicketAuthor['role'] = 'user',
): TicketAuthor {
  const src = raw ?? {};
  const authorType = String(src.authorType ?? src.role ?? fallbackRole);
  const role: TicketAuthor['role'] = authorType === 'admin' ? 'admin' : 'user';
  return {
    id: String(src.id ?? ''),
    name: String(src.name || (role === 'admin' ? 'Admin' : 'User')),
    role,
    avatar: src.avatar
      ? String(src.avatar)
      : src.avatarUrl
        ? String(src.avatarUrl)
        : undefined,
  };
}

export function normalizeTicketReply(raw: Record<string, unknown>): TicketReply {
  const authorRaw = (raw.author as Record<string, unknown> | undefined) ?? {};
  const authorType = String(raw.authorType ?? authorRaw.role ?? 'user');
  const attachmentsRaw = Array.isArray(raw.attachments) ? raw.attachments : [];
  return {
    id: String(raw.id ?? ''),
    ticketId: String(raw.ticketId ?? raw.ticket_id ?? ''),
    author: normalizeTicketAuthor(
      { ...authorRaw, authorType },
      authorType === 'admin' ? 'admin' : 'user',
    ),
    body: String(raw.body ?? raw.message ?? ''),
    createdAt: String(raw.createdAt ?? raw.created_at ?? new Date().toISOString()),
    attachments: attachmentsRaw.map((a, i) => {
      if (typeof a === 'string') return { url: a, name: `Attachment ${i + 1}` };
      const obj = (a ?? {}) as Record<string, unknown>;
      return {
        url: String(obj.url ?? ''),
        name: String(obj.name ?? `Attachment ${i + 1}`),
      };
    }),
  };
}

export function normalizeSupportTicket(raw: Record<string, unknown>): SupportTicket {
  const userRaw = (raw.user as Record<string, unknown> | undefined) ?? {};
  const assignedRaw =
    (raw.assignedTo as Record<string, unknown> | undefined) ??
    (raw.assignedAdmin as Record<string, unknown> | undefined);

  return {
    id: String(raw.id ?? ''),
    subject: String(raw.subject ?? ''),
    description: String(raw.description ?? ''),
    category: asTicketCategory(raw.category),
    status: asTicketStatus(raw.status),
    priority: asTicketPriority(raw.priority),
    user: normalizeTicketAuthor(userRaw, 'user'),
    assignedTo: assignedRaw ? normalizeTicketAuthor(assignedRaw, 'admin') : undefined,
    createdAt: String(raw.createdAt ?? raw.created_at ?? new Date().toISOString()),
    updatedAt: String(raw.updatedAt ?? raw.updated_at ?? new Date().toISOString()),
    resolvedAt: raw.resolvedAt
      ? String(raw.resolvedAt)
      : raw.resolved_at
        ? String(raw.resolved_at)
        : undefined,
    repliesCount: Number(raw.repliesCount ?? raw.replyCount ?? raw.reply_count ?? 0) || 0,
    unread: Boolean(raw.unread),
  };
}

export function normalizeSupportTicketDetail(raw: Record<string, unknown>): SupportTicketDetail {
  const base = normalizeSupportTicket(raw);
  const repliesRaw = Array.isArray(raw.replies) ? raw.replies : [];
  const replies = repliesRaw.map((r) => normalizeTicketReply((r ?? {}) as Record<string, unknown>));

  // Seed the thread with the original description when the backend has no replies yet.
  if (replies.length === 0 && base.description) {
    replies.push({
      id: `desc_${base.id}`,
      ticketId: base.id,
      author: base.user,
      body: base.description,
      createdAt: base.createdAt,
    });
  }

  return {
    ...base,
    replies,
    repliesCount: Math.max(base.repliesCount, replies.length),
  };
}

export function normalizeTicketList(payload: unknown): Paginated<SupportTicket> {
  const obj = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
  const rows = Array.isArray(obj.tickets)
    ? (obj.tickets as Record<string, unknown>[])
    : Array.isArray(obj.data)
      ? (obj.data as Record<string, unknown>[])
      : Array.isArray(payload)
        ? (payload as Record<string, unknown>[])
        : [];
  const pagination = (obj.pagination ?? {}) as Record<string, unknown>;
  const data = rows.map(normalizeSupportTicket);
  const page = Number(pagination.page ?? obj.page ?? 1);
  const pageSize = Number(
    pagination.limit ?? pagination.pageSize ?? obj.pageSize ?? (data.length || 20),
  );
  const total = Number(pagination.total ?? obj.total ?? data.length);

  return {
    data,
    total: Number.isFinite(total) ? total : data.length,
    page: Number.isFinite(page) ? page : 1,
    pageSize: Number.isFinite(pageSize) ? pageSize : 20,
  };
}
