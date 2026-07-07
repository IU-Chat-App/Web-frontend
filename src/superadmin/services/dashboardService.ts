import api, { unwrap } from './api';
import type {
  ActivityItem,
  AppUser,
  DashboardOverview,
  Paginated,
  RegistrationsRangeResponse,
} from '../types';

export interface RegistrationsRangeParams {
  from: string;
  to: string;
}

export const dashboardService = {
  overview: () => unwrap<DashboardOverview>(api.get('/admin/dashboard/overview')),

  recentActivity: (limit = 20) =>
    unwrap<ActivityItem[]>(api.get('/admin/dashboard/recent-activity', { params: { limit } })),

  recentUsers: async (limit = 10): Promise<AppUser[]> => {
    const res = await unwrap<Paginated<AppUser> | AppUser[]>(
      api.get('/admin/users', { params: { page: 1, pageSize: limit, sort: 'latest' } }),
    );
    if (Array.isArray(res)) return res;
    return res.data ?? [];
  },

  registrationsRange: (params: RegistrationsRangeParams) =>
    unwrap<RegistrationsRangeResponse>(
      api.get('/admin/analytics/registrations', { params }),
    ),

  userGrowth: (days = 30) =>
    unwrap<{ points: { date: string; count: number }[] }>(
      api.get('/admin/dashboard/user-growth', { params: { days } }),
    ),
};

export default dashboardService;
