import api, { ADMIN_KEY, isDevMockToken, tokenStorage, unwrap } from './api';
import { DEV_TOKEN_PREFIX } from './apiConfig';
import { isNetworkFailure } from '../utils/apiDebug';
import { readJson } from '../utils/storage';
import type { AdminUser, LoginRequest, LoginResponse } from '../types';

/**
 * Authentication service. Wraps the backend auth endpoints.
 *
 * In development (`npm run dev`) we fall back to a local mock session only when
 * the backend is unreachable (network / CORS). Auth failures (401/403) still
 * surface so bad credentials are not silently accepted.
 */

function normalizeAdminUser(raw: unknown): AdminUser {
  const src = (raw ?? {}) as Record<string, unknown>;
  const roleRaw = String(src.role ?? 'admin');
  const role =
    roleRaw === 'superadmin' || roleRaw === 'super_admin'
      ? 'super_admin'
      : roleRaw === 'moderator'
        ? 'moderator'
        : 'admin';

  return {
    id: String(src.id ?? ''),
    name: String(src.name ?? 'Admin'),
    email: String(src.email ?? ''),
    role,
    avatar: src.avatar ? String(src.avatar) : undefined,
    createdAt: src.createdAt
      ? String(src.createdAt)
      : src.created_at
        ? String(src.created_at)
        : undefined,
  };
}

function makeMockLoginResponse(payload: LoginRequest): LoginResponse {
  const email = payload.email.trim() || 'admin@iuindia.com';
  const name =
    email
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase()) || 'Super Admin';
  return {
    token: `${DEV_TOKEN_PREFIX}${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
    admin: {
      id: 'admin_dev',
      name,
      email,
      role: 'super_admin',
      createdAt: new Date().toISOString(),
    },
  };
}

export const authService = {
  login: async (payload: LoginRequest): Promise<LoginResponse> => {
    try {
      const res = await unwrap<{ token: string; admin: unknown }>(
        api.post('/admin/auth/login', payload),
      );
      return {
        token: res.token,
        admin: normalizeAdminUser(res.admin),
      };
    } catch (err) {
      if (import.meta.env.DEV && isNetworkFailure(err)) {
        // eslint-disable-next-line no-console
        console.warn(
          '[authService] Backend unreachable — using a local DEV mock session. ' +
            'This only happens in `npm run dev` when the API cannot be reached.',
          err,
        );
        return makeMockLoginResponse(payload);
      }
      throw err;
    }
  },

  me: async (): Promise<AdminUser> => {
    // If the active token was issued by the dev fallback above, short-circuit
    // straight to the cached admin record so a page reload doesn't kick the
    // user out while the real backend is still offline.
    const token = tokenStorage.get();
    if (isDevMockToken(token)) {
      const cached = readJson<AdminUser>(ADMIN_KEY);
      if (cached) return cached;
    }
    // Backend may return either { admin: AdminUser } or AdminUser directly.
    const payload = await unwrap<AdminUser | { admin: AdminUser }>(
      api.get('/admin/auth/me'),
    );
    if (payload && typeof payload === 'object' && 'admin' in payload) {
      return normalizeAdminUser((payload as { admin: AdminUser }).admin);
    }
    return normalizeAdminUser(payload);
  },

  logout: () => api.post('/admin/auth/logout').catch(() => undefined),
};

export default authService;
