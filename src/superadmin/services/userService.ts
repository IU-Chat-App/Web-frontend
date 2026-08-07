import api, { unwrap } from './api';
import { toDateInputValue } from '../utils/dateRanges';
import type { AppUser, Paginated, UserSort, UserStatus } from '../types';

export interface ListUsersParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: '' | UserStatus;
  sort?: UserSort;
  online?: boolean;
  /** Filter: only users whose `createdAt >= registeredFrom` (`YYYY-MM-DD`). */
  registeredFrom?: string;
  /** Filter: only users whose `createdAt <= registeredTo` (`YYYY-MM-DD`, inclusive). */
  registeredTo?: string;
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
  data?: BackendUserRow[];
  pagination?: { page?: number; limit?: number; total?: number; totalPages?: number };
  total?: number;
  page?: number;
  pageSize?: number;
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

function toBackendStatus(
  status: '' | UserStatus | undefined,
  online?: boolean,
): string {
  if (online) return 'online';
  if (status === 'pending') return 'inactive';
  if (status === 'active' || status === 'blocked') return status;
  return '';
}

function sortUsers(users: AppUser[], sort?: UserSort): AppUser[] {
  const list = [...users];
  switch (sort) {
    case 'oldest':
      return list.sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      );
    case 'name_asc':
      return list.sort((a, b) => a.name.localeCompare(b.name));
    case 'name_desc':
      return list.sort((a, b) => b.name.localeCompare(a.name));
    case 'last_active':
      return list.sort((a, b) => {
        const at = a.isOnline ? Number.MAX_SAFE_INTEGER : new Date(a.lastSeen || 0).getTime();
        const bt = b.isOnline ? Number.MAX_SAFE_INTEGER : new Date(b.lastSeen || 0).getTime();
        return bt - at;
      });
    case 'latest':
    default:
      return list.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
  }
}

function filterByRegisteredDate(
  users: AppUser[],
  registeredFrom?: string,
  registeredTo?: string,
): AppUser[] {
  if (!registeredFrom && !registeredTo) return users;
  return users.filter((u) => {
    const day = toDateInputValue(u.createdAt);
    if (registeredFrom && day < registeredFrom) return false;
    if (registeredTo && day > registeredTo) return false;
    return true;
  });
}

function normalizeListPayload(payload: BackendUsersList | AppUser[] | null | undefined): Paginated<AppUser> {
  if (Array.isArray(payload)) {
    return { data: payload, total: payload.length, page: 1, pageSize: payload.length || 20 };
  }
  const rows = payload?.users ?? payload?.data ?? [];
  const mapped = rows.map(mapBackendUser);
  return {
    data: mapped,
    total: Number(payload?.pagination?.total ?? payload?.total ?? mapped.length),
    page: Number(payload?.pagination?.page ?? payload?.page ?? 1),
    pageSize: Number(payload?.pagination?.limit ?? payload?.pageSize ?? (mapped.length || 20)),
  };
}

/**
 * User management service.
 *
 * Adapts Core-Backend routes:
 *   GET    /admin/users?page=&limit=&search=&status=
 *   GET    /admin/users/:id
 *   PATCH  /admin/users/:id/block
 *   PATCH  /admin/users/:id/unblock
 *   DELETE /admin/users/:id
 */
export const userService = {
  list: async (params: ListUsersParams = {}): Promise<Paginated<AppUser>> => {
    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 20;
    const payload = await unwrap<BackendUsersList | AppUser[]>(
      api.get('/admin/users', {
        params: {
          page,
          limit: pageSize,
          search: params.search || '',
          status: toBackendStatus(params.status, params.online),
        },
      }),
    );

    let result = normalizeListPayload(payload);
    result = {
      ...result,
      data: sortUsers(
        filterByRegisteredDate(result.data, params.registeredFrom, params.registeredTo),
        params.sort,
      ),
    };

    // When a registration-date filter is active the backend can't apply it,
    // so total reflects the filtered page set (still safe for the UI).
    if (params.registeredFrom || params.registeredTo) {
      result = { ...result, total: result.data.length };
    }

    return result;
  },

  get: async (id: string): Promise<AppUser> => {
    const payload = await unwrap<BackendUserRow | { user: BackendUserRow }>(
      api.get(`/admin/users/${id}`),
    );
    const row =
      payload && typeof payload === 'object' && 'user' in payload
        ? (payload as { user: BackendUserRow }).user
        : (payload as BackendUserRow);
    return mapBackendUser(row);
  },

  block: async (id: string): Promise<AppUser> => {
    const row = await unwrap<BackendUserRow>(
      api.patch(`/admin/users/${id}/block`, { reason: '' }),
    );
    return mapBackendUser(row);
  },

  unblock: async (id: string): Promise<AppUser> => {
    const row = await unwrap<BackendUserRow>(api.patch(`/admin/users/${id}/unblock`));
    return mapBackendUser(row);
  },

  remove: (id: string) => api.delete(`/admin/users/${id}`),

  /** Export all users by paginating through the API server-side (max 50 pages). */
  exportAll: async (params: ListUsersParams = {}): Promise<AppUser[]> => {
    const pageSize = 100;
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
