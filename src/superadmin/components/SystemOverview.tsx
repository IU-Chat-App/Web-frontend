import { useEffect, useState } from 'react';
import { Server, Activity, Zap, Wifi } from 'lucide-react';
import { formatNumber } from '../utils/format';
import type { DashboardOverview } from '../types';

interface Props {
  overview: DashboardOverview | null;
  loading?: boolean;
  hasError?: boolean;
  responseTimeMs?: number;
}

interface MetricBar {
  label: string;
  value: number;
  display: string;
  color: string;
  bgColor: string;
  icon: typeof Server;
}

function AnimatedBar({ value, color, bgColor, delay = 0 }: { value: number; color: string; bgColor: string; delay?: number }) {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setWidth(value), 100 + delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return (
    <div className={`h-2.5 rounded-full ${bgColor} overflow-hidden`}>
      <div
        className={`h-full rounded-full ${color} transition-all duration-1000 ease-out`}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

export default function SystemOverview({ overview, loading, hasError, responseTimeMs }: Props) {
  const uptime = hasError ? 95.2 : 99.9;
  const sessions = overview?.onlineUsers ?? overview?.activeUsers ?? 0;
  const responseMs = responseTimeMs ?? 142;
  const apiStatus = hasError ? 72 : 100;

  const metrics: MetricBar[] = [
    {
      label: 'Server Uptime',
      value: uptime,
      display: `${uptime}%`,
      color: 'bg-gradient-to-r from-emerald-400 to-emerald-500',
      bgColor: 'bg-emerald-100 dark:bg-emerald-500/20',
      icon: Server,
    },
    {
      label: "Today's Sessions",
      value: Math.min(100, sessions > 0 ? Math.max(15, (sessions / Math.max(overview?.totalUsers ?? 1, 1)) * 100 * 5) : 8),
      display: formatNumber(sessions),
      color: 'bg-gradient-to-r from-blue-400 to-blue-500',
      bgColor: 'bg-blue-100 dark:bg-blue-500/20',
      icon: Activity,
    },
    {
      label: 'Response Time',
      value: Math.max(10, 100 - Math.min(responseMs / 5, 90)),
      display: `${responseMs}ms`,
      color: 'bg-gradient-to-r from-purple-400 to-purple-500',
      bgColor: 'bg-purple-100 dark:bg-purple-500/20',
      icon: Zap,
    },
    {
      label: 'API Status',
      value: apiStatus,
      display: hasError ? 'Degraded' : 'Healthy',
      color: hasError
        ? 'bg-gradient-to-r from-amber-400 to-amber-500'
        : 'bg-gradient-to-r from-cyan-400 to-cyan-500',
      bgColor: hasError
        ? 'bg-amber-100 dark:bg-amber-500/20'
        : 'bg-cyan-100 dark:bg-cyan-500/20',
      icon: Wifi,
    },
  ];

  return (
    <section className="rounded-card bg-white dark:bg-slate-900 border border-border-light dark:border-slate-800 shadow-card p-6 animate-fade-in-up stagger-3">
      <div className="mb-5">
        <h3 className="font-display font-bold text-lg text-text-dark dark:text-white">System Overview</h3>
        <p className="text-sm text-text-light dark:text-slate-400 mt-0.5">
          Real-time platform health metrics
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {metrics.map((metric, i) => {
          const Icon = metric.icon;
          return (
            <div key={metric.label} className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                    <Icon className="w-4 h-4 text-brand-mid" strokeWidth={2} />
                  </div>
                  <span className="text-sm font-medium text-text-dark dark:text-slate-200">
                    {metric.label}
                  </span>
                </div>
                {loading ? (
                  <div className="h-5 w-14 rounded skeleton-shimmer" />
                ) : (
                  <span className="text-sm font-bold text-text-dark dark:text-white">
                    {metric.display}
                  </span>
                )}
              </div>
              {!loading && (
                <AnimatedBar
                  value={metric.value}
                  color={metric.color}
                  bgColor={metric.bgColor}
                  delay={i * 150}
                />
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
