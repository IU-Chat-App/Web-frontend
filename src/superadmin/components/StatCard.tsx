import { ReactNode } from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { useAnimatedCounter } from '../hooks/useAnimatedCounter';
import { formatNumber } from '../utils/format';
import MiniSparkline from './MiniSparkline';

interface Props {
  label: string;
  value: ReactNode;
  numericValue?: number;
  delta?: string;
  trend?: 'up' | 'down' | 'flat';
  icon?: ReactNode;
  tint?: 'blue' | 'green' | 'purple' | 'orange' | 'cyan' | 'pink' | 'emerald' | 'sky' | 'indigo' | 'rose' | 'amber';
  loading?: boolean;
  sparkSeed?: number;
}

const tintConfig: Record<
  NonNullable<Props['tint']>,
  { bg: string; iconBg: string; color: string; spark: string }
> = {
  blue: {
    bg: 'from-blue-50 to-white dark:from-blue-500/10 dark:to-slate-900',
    iconBg: 'bg-blue-100 dark:bg-blue-500/20',
    color: '#3B82F6',
    spark: '#3B82F6',
  },
  green: {
    bg: 'from-emerald-50 to-white dark:from-emerald-500/10 dark:to-slate-900',
    iconBg: 'bg-emerald-100 dark:bg-emerald-500/20',
    color: '#22C55E',
    spark: '#22C55E',
  },
  emerald: {
    bg: 'from-emerald-50 to-white dark:from-emerald-500/10 dark:to-slate-900',
    iconBg: 'bg-emerald-100 dark:bg-emerald-500/20',
    color: '#22C55E',
    spark: '#22C55E',
  },
  purple: {
    bg: 'from-purple-50 to-white dark:from-purple-500/10 dark:to-slate-900',
    iconBg: 'bg-purple-100 dark:bg-purple-500/20',
    color: '#8B5CF6',
    spark: '#8B5CF6',
  },
  orange: {
    bg: 'from-amber-50 to-white dark:from-amber-500/10 dark:to-slate-900',
    iconBg: 'bg-amber-100 dark:bg-amber-500/20',
    color: '#F59E0B',
    spark: '#F59E0B',
  },
  amber: {
    bg: 'from-amber-50 to-white dark:from-amber-500/10 dark:to-slate-900',
    iconBg: 'bg-amber-100 dark:bg-amber-500/20',
    color: '#F59E0B',
    spark: '#F59E0B',
  },
  cyan: {
    bg: 'from-cyan-50 to-white dark:from-cyan-500/10 dark:to-slate-900',
    iconBg: 'bg-cyan-100 dark:bg-cyan-500/20',
    color: '#06B6D4',
    spark: '#06B6D4',
  },
  pink: {
    bg: 'from-pink-50 to-white dark:from-pink-500/10 dark:to-slate-900',
    iconBg: 'bg-pink-100 dark:bg-pink-500/20',
    color: '#EC4899',
    spark: '#EC4899',
  },
  rose: {
    bg: 'from-pink-50 to-white dark:from-pink-500/10 dark:to-slate-900',
    iconBg: 'bg-pink-100 dark:bg-pink-500/20',
    color: '#EC4899',
    spark: '#EC4899',
  },
  sky: {
    bg: 'from-purple-50 to-white dark:from-purple-500/10 dark:to-slate-900',
    iconBg: 'bg-purple-100 dark:bg-purple-500/20',
    color: '#8B5CF6',
    spark: '#8B5CF6',
  },
  indigo: {
    bg: 'from-cyan-50 to-white dark:from-cyan-500/10 dark:to-slate-900',
    iconBg: 'bg-cyan-100 dark:bg-cyan-500/20',
    color: '#06B6D4',
    spark: '#06B6D4',
  },
};

const TrendIcon = {
  up: TrendingUp,
  down: TrendingDown,
  flat: Minus,
};

export default function StatCard({
  label,
  value,
  numericValue,
  delta,
  trend = 'flat',
  icon,
  tint = 'blue',
  loading,
  sparkSeed = 42,
}: Props) {
  const config = tintConfig[tint];
  const parsed =
    numericValue ??
    (typeof value === 'string' || typeof value === 'number'
      ? Number(String(value).replace(/,/g, ''))
      : 0);
  const animated = useAnimatedCounter(Number.isFinite(parsed) ? parsed : 0, 800, !loading);
  const Trend = TrendIcon[trend];

  return (
    <div
      className={`relative overflow-hidden rounded-card border border-border-light dark:border-slate-800
        bg-gradient-to-br ${config.bg} p-5 shadow-card
        hover:shadow-card-hover hover:-translate-y-1 transition-all duration-300
        opacity-0 animate-fade-in-up`}
    >
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-text-light dark:text-slate-400">
            {label}
          </p>
          {loading ? (
            <div className="mt-3 h-9 w-28 rounded-lg skeleton-shimmer" />
          ) : (
            <p className="mt-2 text-3xl font-display font-bold text-text-dark dark:text-white truncate animate-count-up">
              {numericValue !== undefined || (typeof value === 'string' && /^\d/.test(String(value)))
                ? formatNumber(animated)
                : value}
            </p>
          )}
          {delta && !loading && (
            <p
              className={`mt-2 inline-flex items-center gap-1 text-xs font-semibold ${
                trend === 'up'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : trend === 'down'
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-text-light dark:text-slate-400'
              }`}
            >
              <Trend className="w-3.5 h-3.5" strokeWidth={2.5} />
              {delta}
            </p>
          )}
        </div>

        <div className="flex flex-col items-end gap-2">
          {icon && (
            <div
              className={`w-11 h-11 rounded-2xl ${config.iconBg} flex items-center justify-center shadow-soft`}
              style={{ color: config.color }}
            >
              {icon}
            </div>
          )}
          {!loading && (
            <MiniSparkline color={config.spark} seed={sparkSeed} trend={trend} />
          )}
        </div>
      </div>
    </div>
  );
}
