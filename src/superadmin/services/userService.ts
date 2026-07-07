import api, { unwrap } from './api';
import type { AppUser, Paginated, UserSort, UserStatus } from '../types';

export interface ListUsersParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: '' | UserStatus;
  sort?: UserSort;
  online?: boolean;
  registeredFrom?: string;
  registeredTo?: string;
}

type BackendUser = {
  id: string;
  name?: string;
  display_name?: string;
  phone?: string | null;
  phone_number?: string | null;
  email?: string | null;
  avatar?: string;
  avatarUrl?: string | null;
  isActive?: boolean;
  is_active?: boolean;
  isBlocked?: boolean;
  is_blocked?: boolean;
  isOnline?: boolean;
  is_online?: boolean;
  lastSeen?: string;
  lastSeenAt?: string | null;
  last_seen_at?: string | null;
  createdAt?: string;
  created_at?: string;
};

type BackendUsersList =
  | Paginated<BackendUser>
  | { users: BackendUser[]; pagination: { total: number; page: number; limit: number } };

function mapUser(row: BackendUser): AppUser {
  const blocked = row.isBlocked ?? row.is_blocked ?? false;
  const active = row.isActive ?? row.is_active ?? true;
  let status: UserStatus = 'active';
  if (blocked) status = 'blocked';
  else if (!active) status = 'pending';

  return {
    id: row.id,
    name: row.name || row.display_name || 'Unknown',
    phone: row.phone || row.phone_number || '',
    email: row.email ?? undefined,
    avatar: row.avatar || row.avatarUrl || undefined,
    status,
    isOnline: row.isOnline ?? row.is_online ?? false,
    lastSeen: row.lastSeen || row.lastSeenAt || row.last_seen_at || undefined,
    createdAt: row.createdAt || row.created_at || new Date().toISOString(),
  };
}

function normalizeList(raw: BackendUsersList): Paginated<AppUser> {
  if ('users' in raw && Array.isArray(raw.users)) {
    return {
      data: raw.users.map(mapUser),
      total: raw.pagination?.total ?? raw.users.length,
      page: raw.pagination?.page ?? 1,
      pageSize: raw.pagination?.limit ?? raw.users.length,
    };
  }
  const paginated = raw as Paginated<BackendUser>;
  return {
    data: (paginated.data ?? []).map(mapUser),
    total: paginated.total ?? 0,
    page: paginated.page ?? 1,
    pageSize: paginated.pageSize ?? 20,
  };
}

export const userService = {
  list: async (params: ListUsersParams = {}) => {
    const { pageSize, ...rest } = params;
    const raw = await unwrap<BackendUsersList>(
      api.get('/admin/users', { params: { ...rest, pageSize, limit: pageSize } }),
    );
    return normalizeList(raw);
  },

  get: async (id: string) => {
    const raw = await unwrap<BackendUser | { user: BackendUser }>(api.get(`/admin/users/${id}`));
    const row = raw && typeof raw === 'object' && 'user' in raw ? raw.user : raw;
    return mapUser(row as BackendUser);
  },

  block: async (id: string) => mapUser(await unwrap<BackendUser>(api.patch(`/admin/users/${id}/block`))),
  unblock: async (id: string) => mapUser(await unwrap<BackendUser>(api.patch(`/admin/users/${id}/unblock`))),
  remove: (id: string) => api.delete(`/admin/users/${id}`),

  exportAll: async (params: ListUsersParams = {}): Promise<AppUser[]> => {
    const pageSize = 200;
    const collected: AppUser[] = [];
    let page = 1;
    while (page <= 50) {
      const res = await userService.list({ ...params, page, pageSize });
      collected.push(...res.data);
      if (collected.length >= res.total || res.data.length < pageSize) break;
      page += 1;
    }
    return collected;
  },
};

export default userService;
