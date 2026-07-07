import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import dashboardService from '../services/dashboardService';
import { getSocket, SOCKET_EVENTS } from '../utils/socket';
import StatCard from '../components/StatCard';
import RecentActivity from '../components/RecentActivity';
import RecentUsersTable from '../components/RecentUsersTable';
import RegistrationsPanel from '../components/RegistrationsPanel';
import { useTheme } from '../hooks/useTheme';
import { formatNumber } from '../utils/format';
import type { ActivityItem, AppUser, DashboardOverview } from '../types';

const REFRESH_MS = 60_000;
const ACTIVITY_LIMIT = 20;
const RECENT_USERS_LIMIT = 6;

function formatDelta(pct?: number) {
  if (pct == null || Number.isNaN(pct)) return undefined;
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(1)}% vs previous period`;
}

function trendFromPct(pct?: number): 'up' | 'down' | 'flat' {
  if (pct == null || pct === 0) return 'flat';
  return pct > 0 ? 'up' : 'down';
}

export default function Dashboard() {
  const { theme } = useTheme();
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [recent, setRecent] = useState<ActivityItem[]>([]);
  const [recentUsers, setRecentUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingRecent, setLoadingRecent] = useState(true);

  const growthChart = useMemo(
    () =>
      (overview?.growthChart ?? []).map((p) => ({
        date: p.date,
        value: p.count,
      })),
    [overview?.growthChart],
  );

  const axisColor = theme === 'dark' ? '#94A3B8' : '#64748B';
  const gridColor = theme === 'dark' ? '#1E293B' : '#E2E8F0';
  const tooltipBg = theme === 'dark' ? '#0F172A' : '#FFFFFF';
  const tooltipBorder = theme === 'dark' ? '#1E293B' : '#E2E8F0';

  const loadAll = useCallback(async () => {
    const results = await Promise.allSettled([
      dashboardService.overview(),
      dashboardService.recentUsers(RECENT_USERS_LIMIT),
    ]);
    if (results[0].status === 'fulfilled') setOverview(results[0].value);
    if (results[1].status === 'fulfilled') setRecentUsers(results[1].value);
  }, []);

  const loadRecent = useCallback(async () => {
    try {
      setRecent(await dashboardService.recentActivity(ACTIVITY_LIMIT));
    } catch {
      setRecent([]);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        await loadAll();
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    (async () => {
      setLoadingRecent(true);
      try {
        await loadRecent();
      } finally {
        if (!cancelled) setLoadingRecent(false);
      }
    })();

    const t = setInterval(() => loadAll(), REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [loadAll, loadRecent]);

  useEffect(() => {
    const socket = getSocket();

    function onStats(payload: Partial<DashboardOverview>) {
      setOverview((prev) => (prev ? { ...prev, ...payload } : (payload as DashboardOverview)));
    }
    function onPresence(payload: { onlineUsers: number }) {
      setOverview((prev) => (prev ? { ...prev, onlineUsers: payload.onlineUsers } : prev));
    }
    function onActivity(item: ActivityItem) {
      setRecent((prev) => [item, ...prev].slice(0, ACTIVITY_LIMIT));
    }
    function onRegistration() {
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              totalUsers: prev.totalUsers + 1,
              usersToday: prev.usersToday + 1,
              usersThisWeek: prev.usersThisWeek + 1,
              usersThisMonth: prev.usersThisMonth + 1,
              usersThisYear: (prev.usersThisYear ?? 0) + 1,
            }
          : prev,
      );
    }

    socket.on(SOCKET_EVENTS.STATS, onStats);
    socket.on(SOCKET_EVENTS.PRESENCE, onPresence);
    socket.on(SOCKET_EVENTS.ACTIVITY, onActivity);
    socket.on(SOCKET_EVENTS.REGISTRATION, onRegistration);

    return () => {
      socket.off(SOCKET_EVENTS.STATS, onStats);
      socket.off(SOCKET_EVENTS.PRESENCE, onPresence);
      socket.off(SOCKET_EVENTS.ACTIVITY, onActivity);
      socket.off(SOCKET_EVENTS.REGISTRATION, onRegistration);
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-text-dark dark:text-white">
            Dashboard
          </h2>
          <p className="text-sm text-text-light dark:text-slate-400 mt-1">
            Real-time overview of your IU Chat platform.
          </p>
        </div>
        <span className="text-xs text-text-light dark:text-slate-500">
          Auto-refresh every 60s
        </span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          label="Total Users"
          value={formatNumber(overview?.totalUsers)}
          delta={overview?.growthRate != null ? `${overview.growthRate.toFixed(1)}% monthly growth` : 'All-time'}
          trend="up"
          tint="blue"
          loading={loading}
        />
        <StatCard
          label="Joined Today"
          value={formatNumber(overview?.usersToday)}
          delta={formatDelta(overview?.changes?.today)}
          trend={trendFromPct(overview?.changes?.today)}
          tint="emerald"
          loading={loading}
        />
        <StatCard
          label="Joined This Week"
          value={formatNumber(overview?.usersThisWeek)}
          delta={formatDelta(overview?.changes?.week)}
          trend={trendFromPct(overview?.changes?.week)}
          tint="sky"
          loading={loading}
        />
        <StatCard
          label="Joined This Month"
          value={formatNumber(overview?.usersThisMonth)}
          delta={formatDelta(overview?.changes?.month)}
          trend={trendFromPct(overview?.changes?.month)}
          tint="purple"
          loading={loading}
        />
        <StatCard
          label="Joined This Year"
          value={formatNumber(overview?.usersThisYear)}
          delta={formatDelta(overview?.changes?.year)}
          trend={trendFromPct(overview?.changes?.year)}
          tint="indigo"
          loading={loading}
        />
        <StatCard
          label="Open Tickets"
          value={formatNumber(overview?.totalReports)}
          delta={(overview?.totalReports ?? 0) > 0 ? 'Needs attention' : 'All clear'}
          trend={(overview?.totalReports ?? 0) > 0 ? 'down' : 'flat'}
          tint="rose"
          loading={loading}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 space-y-4">
          <RegistrationsPanel />
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft p-5">
            <h3 className="font-display font-semibold text-text-dark dark:text-white mb-1">
              User Growth (30 days)
            </h3>
            <p className="text-xs text-text-light dark:text-slate-400 mb-4">
              Daily new registrations from the database
            </p>
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer>
                <LineChart data={growthChart} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: axisColor }} />
                  <YAxis tick={{ fontSize: 11, fill: axisColor }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      background: tooltipBg,
                      border: `1px solid ${tooltipBorder}`,
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="#0084FF"
                    strokeWidth={2}
                    dot={false}
                    name="New users"
                    isAnimationActive={!loading}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
        <RecentUsersTable users={recentUsers} loading={loading} />
      </div>

      <RecentActivity items={recent} loading={loadingRecent} />
    </div>
  );
}
