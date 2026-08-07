import api, { unwrap } from './api';
import { normalizeAppUser, normalizeUserList } from '../utils/normalizeApi';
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

/**
 * User management service. All data comes from the backend.
 *
 * Backend endpoints:
 *   GET    /admin/users?page=&limit=&search=&status=&sort=&online=&registeredFrom=&registeredTo=
 *   GET    /admin/users/:id
 *   PATCH  /admin/users/:id/block
 *   PATCH  /admin/users/:id/unblock
 *   DELETE /admin/users/:id
 */
export const userService = {
  list: async (params: ListUsersParams = {}): Promise<Paginated<AppUser>> => {
    const res = await unwrap<unknown>(
      api.get('/admin/users', {
        params: {
          page: params.page ?? 1,
          limit: Math.min(100, params.pageSize ?? 20),
          search: params.search || undefined,
          status: params.status || undefined,
          sort: params.sort || undefined,
          online: params.online ? true : undefined,
          registeredFrom: params.registeredFrom || undefined,
          registeredTo: params.registeredTo || undefined,
        },
      }),
    );
    return normalizeUserList(res);
  },

  get: async (id: string): Promise<AppUser> => {
    const res = await unwrap<{ user?: Record<string, unknown> } | Record<string, unknown>>(
      api.get(`/admin/users/${id}`),
    );
    const raw =
      res && typeof res === 'object' && 'user' in res
        ? (res.user as Record<string, unknown>)
        : (res as Record<string, unknown>);
    return normalizeAppUser(raw);
  },

  block: (id: string) =>
    unwrap<AppUser>(api.patch(`/admin/users/${id}/block`)).then((u) =>
      normalizeAppUser(u as unknown as Record<string, unknown>),
    ),
  unblock: (id: string) =>
    unwrap<AppUser>(api.patch(`/admin/users/${id}/unblock`)).then((u) =>
      normalizeAppUser(u as unknown as Record<string, unknown>),
    ),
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
