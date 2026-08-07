import { useCallback, useEffect, useState } from 'react';
import { Users, UserPlus, Calendar, CalendarDays, Zap, Ticket } from 'lucide-react';
import dashboardService from '../services/dashboardService';
import { getSocket, SOCKET_EVENTS } from '../utils/socket';
import { normalizeDashboardOverview, type BackendDashboardStats } from '../utils/normalizeApi';
import ErrorBoundary from '../components/ErrorBoundary';
import DashboardHeader from '../components/DashboardHeader';
import QuickActionsPanel from '../components/QuickActionsPanel';
import SystemOverview from '../components/SystemOverview';
import StatCard from '../components/StatCard';
import RecentActivity from '../components/RecentActivity';
import RecentUsersTable from '../components/RecentUsersTable';
import RegistrationsPanel from '../components/RegistrationsPanel';
import type { ActivityItem, AppUser, DashboardOverview } from '../types';

const REFRESH_MS = 60_000;
const ACTIVITY_LIMIT = 20;
const RECENT_USERS_LIMIT = 6;

const iconSize = 'w-5 h-5';

/**
 * Super Admin dashboard — live metrics, registrations explorer, and activity feed.
 */
export default function Dashboard() {
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [recent, setRecent] = useState<ActivityItem[]>([]);
  const [recentUsers, setRecentUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingRecent, setLoadingRecent] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [responseTimeMs, setResponseTimeMs] = useState<number | undefined>();

  const loadAll = useCallback(async () => {
    const start = performance.now();
    const results = await Promise.allSettled([
      dashboardService.overview(),
      dashboardService.recentUsers(RECENT_USERS_LIMIT),
    ]);
    setResponseTimeMs(Math.round(performance.now() - start));

    let hadSuccess = false;
    if (results[0].status === 'fulfilled') {
      setOverview(results[0].value);
      hadSuccess = true;
    }
    if (results[1].status === 'fulfilled') {
      setRecentUsers(results[1].value);
      hadSuccess = true;
    }

    if (!hadSuccess) {
      const reason = results.find((r) => r.status === 'rejected') as PromiseRejectedResult | undefined;
      setError(
        (reason?.reason as { message?: string })?.message ??
          'Unable to load dashboard metrics. Check your connection and try again.',
      );
    } else {
      setError(null);
      setLastUpdated(new Date());
    }
  }, []);

  const loadRecent = useCallback(async () => {
    try {
      setRecent(await dashboardService.recentActivity(ACTIVITY_LIMIT));
    } catch {
      setRecent([]);
    }
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setLoadingRecent(true);
    try {
      await Promise.all([loadAll(), loadRecent()]);
    } finally {
      setLoading(false);
      setLoadingRecent(false);
    }
  }, [loadAll, loadRecent]);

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

    const t = setInterval(() => {
      loadAll().catch(() => undefined);
    }, REFRESH_MS);

    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [loadAll, loadRecent]);

  useEffect(() => {
    const socket = getSocket();

    function onStats(payload: BackendDashboardStats) {
      setOverview((prev) => normalizeDashboardOverview({ ...prev, ...payload }));
      setLastUpdated(new Date());
      setError(null);
    }
    function onPresence(payload: { onlineUsers?: number }) {
      if (typeof payload.onlineUsers !== 'number') return;
      setOverview((prev) =>
        prev ? { ...prev, onlineUsers: payload.onlineUsers as number } : prev,
      );
    }
    function onActivity(item: ActivityItem) {
      setRecent((prev) => [item, ...prev].slice(0, ACTIVITY_LIMIT));
    }
    function onRegistration(payload: { name?: string }) {
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              totalUsers: prev.totalUsers + 1,
              usersToday: prev.usersToday + 1,
              usersThisWeek: prev.usersThisWeek + 1,
              usersThisMonth: prev.usersThisMonth + 1,
            }
          : prev,
      );
      setRecent((prev) => [
        {
          id: `live_${Date.now()}`,
          type: 'user_registered' as const,
          message: 'joined IU Chat',
          userName: payload.name,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ].slice(0, ACTIVITY_LIMIT));
    }

    function onUserBlocked(payload: { userId?: string; at?: string }) {
      setRecent((prev) =>
        [
          {
            id: `blocked_${payload.userId ?? Date.now()}`,
            type: 'user_blocked' as const,
            message: 'was blocked',
            userId: payload.userId,
            createdAt: payload.at ?? new Date().toISOString(),
          },
          ...prev,
        ].slice(0, ACTIVITY_LIMIT),
      );
      setOverview((prev) =>
        prev ? { ...prev, blockedUsers: (prev.blockedUsers ?? 0) + 1 } : prev,
      );
    }

    socket.on(SOCKET_EVENTS.STATS, onStats);
    socket.on(SOCKET_EVENTS.PRESENCE, onPresence);
    socket.on(SOCKET_EVENTS.ACTIVITY, onActivity);
    socket.on(SOCKET_EVENTS.REGISTRATION, onRegistration);
    socket.on('admin:user_blocked', onUserBlocked);

    return () => {
      socket.off(SOCKET_EVENTS.STATS, onStats);
      socket.off(SOCKET_EVENTS.PRESENCE, onPresence);
      socket.off(SOCKET_EVENTS.ACTIVITY, onActivity);
      socket.off(SOCKET_EVENTS.REGISTRATION, onRegistration);
      socket.off('admin:user_blocked', onUserBlocked);
    };
  }, []);

  const growthLabel =
    typeof overview?.growthRate === 'number' && Number.isFinite(overview.growthRate)
      ? `${overview.growthRate.toFixed(1)}% growth`
      : 'All-time';

  const ticketCount = overview?.totalReports ?? overview?.reportedUsers ?? 0;

  return (
    <div className="space-y-6 admin-dashboard">
      <DashboardHeader onRefresh={refresh} refreshing={loading} lastUpdated={lastUpdated} />

      {error && !loading && (
        <div
          role="alert"
          className="rounded-card border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-5 py-4 flex flex-wrap items-center justify-between gap-3 animate-fade-in"
        >
          <p className="text-sm text-amber-900 dark:text-amber-200">{error}</p>
          <button type="button" onClick={refresh} className="btn-danger text-xs !py-2">
            Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {[
          { label: 'Total Users', numericValue: overview?.totalUsers, delta: growthLabel, trend: 'up' as const, tint: 'blue' as const, icon: <Users className={iconSize} strokeWidth={2} />, sparkSeed: 11 },
          { label: "Today's Registrations", numericValue: overview?.usersToday, delta: 'Last 24h', trend: 'up' as const, tint: 'green' as const, icon: <UserPlus className={iconSize} strokeWidth={2} />, sparkSeed: 22 },
          { label: 'Weekly Registrations', numericValue: overview?.usersThisWeek, delta: 'Last 7 days', trend: 'up' as const, tint: 'purple' as const, icon: <Calendar className={iconSize} strokeWidth={2} />, sparkSeed: 33 },
          { label: 'Monthly Registrations', numericValue: overview?.usersThisMonth, delta: 'Last 30 days', trend: 'up' as const, tint: 'orange' as const, icon: <CalendarDays className={iconSize} strokeWidth={2} />, sparkSeed: 44 },
          { label: 'Active Users', numericValue: overview?.activeUsers, delta: `${overview?.onlineUsers ?? 0} online now`, trend: 'up' as const, tint: 'cyan' as const, icon: <Zap className={iconSize} strokeWidth={2} />, sparkSeed: 55 },
          { label: 'Support Tickets', numericValue: ticketCount, delta: ticketCount ? 'Needs attention' : 'All clear', trend: (ticketCount ? 'down' : 'flat') as 'down' | 'flat', tint: 'pink' as const, icon: <Ticket className={iconSize} strokeWidth={2} />, sparkSeed: 66 },
        ].map((card, i) => (
          <div key={card.label} className={`stagger-${i + 1}`}>
            <StatCard
              label={card.label}
              value={card.numericValue ?? 0}
              numericValue={card.numericValue}
              delta={card.delta}
              trend={card.trend}
              tint={card.tint}
              icon={card.icon}
              loading={loading}
              sparkSeed={card.sparkSeed}
            />
          </div>
        ))}
      </div>

      <QuickActionsPanel overview={overview} loading={loading} />

      <SystemOverview
        overview={overview}
        loading={loading}
        hasError={!!error}
        responseTimeMs={responseTimeMs}
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2">
          <ErrorBoundary title="Registrations panel error">
            <RegistrationsPanel />
          </ErrorBoundary>
        </div>
        <ErrorBoundary title="Recent users error">
          <RecentUsersTable users={recentUsers} loading={loading} />
        </ErrorBoundary>
      </div>

      <ErrorBoundary title="Activity feed error">
        <RecentActivity items={recent} loading={loadingRecent} />
      </ErrorBoundary>
    </div>
  );
}
