import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, BarChart3, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import dashboardService from '../services/dashboardService';
import { useTheme } from '../hooks/useTheme';
import {
  DateRange,
  PeriodKey,
  getRange,
  toDateInputValue,
  todayDateInputValue,
} from '../utils/dateRanges';
import { formatNumber } from '../utils/format';
import type { TimeSeriesPoint } from '../types';

const PRESETS: { key: PeriodKey; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'this_week', label: 'This week' },
  { key: 'last_week', label: 'Last week' },
  { key: 'this_month', label: 'This month' },
  { key: 'last_month', label: 'Last month' },
];

type ChartType = 'bar' | 'area';

const CHART_PURPLE = '#7B61FF';
const CHART_PURPLE_LIGHT = '#A855F7';

export default function RegistrationsPanel() {
  const { theme } = useTheme();
  const [activeKey, setActiveKey] = useState<PeriodKey | 'custom'>('today');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [chartType, setChartType] = useState<ChartType>('area');
  const [filterOpen, setFilterOpen] = useState(false);
  const [data, setData] = useState<{ total: number; daily: TimeSeriesPoint[] }>({
    total: 0,
    daily: [],
  });
  const [loading, setLoading] = useState(true);

  const range = useMemo<DateRange | null>(() => {
    if (activeKey === 'custom') {
      if (!customFrom || !customTo) return null;
      const from = new Date(`${customFrom}T00:00:00`).toISOString();
      const to = new Date(`${customTo}T23:59:59.999`).toISOString();
      return { from, to, label: `${customFrom} → ${customTo}` };
    }
    return getRange(activeKey);
  }, [activeKey, customFrom, customTo]);

  const load = useCallback(async () => {
    if (!range) return;
    setLoading(true);
    try {
      const res = await dashboardService.registrationsRange({
        from: range.from,
        to: range.to,
      });
      setData({ total: res.total ?? 0, daily: res.daily ?? [] });
    } catch {
      setData({ total: 0, daily: [] });
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    load();
  }, [load]);

  const axisColor = theme === 'dark' ? '#94A3B8' : '#6B7280';
  const gridColor = theme === 'dark' ? '#1E293B' : '#E5E7EB';
  const tooltipBg = theme === 'dark' ? '#0F172A' : '#FFFFFF';
  const tooltipBorder = theme === 'dark' ? '#334155' : '#E5E7EB';

  const viewUsersHref = range
    ? `/admin/users?registeredFrom=${toDateInputValue(range.from)}&registeredTo=${toDateInputValue(range.to)}`
    : '/admin/users';

  const activeLabel =
    activeKey === 'custom'
      ? 'Custom range'
      : PRESETS.find((p) => p.key === activeKey)?.label ?? 'Select period';

  return (
    <div className="rounded-card bg-white dark:bg-slate-900 border border-border-light dark:border-slate-800 shadow-card p-6 animate-fade-in-up">
      <div className="flex items-start justify-between gap-3 mb-5 flex-wrap">
        <div>
          <h3 className="font-display font-bold text-lg text-text-dark dark:text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-brand-mid" strokeWidth={2} />
            Analytics
          </h3>
          <p className="text-sm text-text-light dark:text-slate-400 mt-0.5">
            {range ? range.label : 'Pick a custom date range'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Chart type toggle */}
          <div className="flex rounded-xl border border-border-light dark:border-slate-700 overflow-hidden">
            <button
              type="button"
              onClick={() => setChartType('area')}
              className={`px-3 py-1.5 text-xs font-semibold transition-colors ${
                chartType === 'area'
                  ? 'bg-gradient-brand text-white'
                  : 'bg-white dark:bg-slate-900 text-text-light hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              Area
            </button>
            <button
              type="button"
              onClick={() => setChartType('bar')}
              className={`px-3 py-1.5 text-xs font-semibold transition-colors ${
                chartType === 'bar'
                  ? 'bg-gradient-brand text-white'
                  : 'bg-white dark:bg-slate-900 text-text-light hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Filter dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setFilterOpen((s) => !s)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-border-light dark:border-slate-700
                bg-white dark:bg-slate-900 text-sm font-medium text-text-dark dark:text-slate-200
                hover:border-brand-mid/30 transition-colors"
            >
              {activeLabel}
              <ChevronDown className={`w-4 h-4 transition-transform ${filterOpen ? 'rotate-180' : ''}`} />
            </button>
            {filterOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setFilterOpen(false)} aria-hidden />
                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-900 border border-border-light dark:border-slate-700 rounded-xl shadow-soft-lg z-20 py-1 overflow-hidden">
                  {PRESETS.map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => {
                        setActiveKey(p.key);
                        setFilterOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2 text-sm transition-colors ${
                        activeKey === p.key
                          ? 'bg-brand-mid/10 text-brand-mid font-semibold'
                          : 'text-text-dark dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveKey('custom');
                      setFilterOpen(false);
                    }}
                    className={`w-full text-left px-4 py-2 text-sm transition-colors ${
                      activeKey === 'custom'
                        ? 'bg-brand-mid/10 text-brand-mid font-semibold'
                        : 'text-text-dark dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    Custom range…
                  </button>
                </div>
              </>
            )}
          </div>

          <Link to={viewUsersHref} className="btn-secondary text-xs !px-3 !py-2 hidden sm:inline-flex">
            View users →
          </Link>
        </div>
      </div>

      {/* Period pills */}
      <div className="flex flex-wrap gap-2 mb-4">
        {PRESETS.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => setActiveKey(p.key)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-200 ${
              activeKey === p.key
                ? 'bg-gradient-brand text-white border-transparent shadow-glow'
                : 'bg-white dark:bg-slate-900 text-text-light dark:text-slate-300 border-border-light dark:border-slate-700 hover:border-brand-mid/30'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {activeKey === 'custom' && (
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <input
            type="date"
            value={customFrom}
            onChange={(e) => setCustomFrom(e.target.value)}
            max={customTo || todayDateInputValue()}
            className="px-3 py-2 border border-border-light dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-text-dark dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-mid/30 focus:border-brand-mid text-sm"
          />
          <span className="text-text-light dark:text-slate-400 text-sm">to</span>
          <input
            type="date"
            value={customTo}
            onChange={(e) => setCustomTo(e.target.value)}
            min={customFrom || undefined}
            max={todayDateInputValue()}
            className="px-3 py-2 border border-border-light dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-text-dark dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-mid/30 focus:border-brand-mid text-sm"
          />
        </div>
      )}

      <div className="mb-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-text-light dark:text-slate-400">
          New registrations
        </p>
        {loading ? (
          <div className="mt-2 h-12 w-36 rounded-xl skeleton-shimmer" />
        ) : (
          <p className="mt-1 text-4xl font-display font-bold text-text-dark dark:text-white">
            {formatNumber(data.total)}
          </p>
        )}
      </div>

      <div style={{ width: '100%', height: 240 }}>
        <ResponsiveContainer>
          {chartType === 'area' ? (
            <AreaChart data={data.daily} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
              <defs>
                <linearGradient id="regAreaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CHART_PURPLE} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={CHART_PURPLE_LIGHT} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: axisColor }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: axisColor }} allowDecimals={false} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  background: tooltipBg,
                  border: `1px solid ${tooltipBorder}`,
                  borderRadius: 12,
                  fontSize: 12,
                  boxShadow: '0 8px 32px rgba(0,0,0,0.08)',
                }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke={CHART_PURPLE}
                strokeWidth={2.5}
                fill="url(#regAreaGradient)"
                name="New users"
                isAnimationActive={!loading}
                animationDuration={1200}
              />
            </AreaChart>
          ) : (
            <BarChart data={data.daily} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: axisColor }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: axisColor }} allowDecimals={false} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  background: tooltipBg,
                  border: `1px solid ${tooltipBorder}`,
                  borderRadius: 12,
                  fontSize: 12,
                  boxShadow: '0 8px 32px rgba(0,0,0,0.08)',
                }}
              />
              <Bar
                dataKey="value"
                fill={CHART_PURPLE}
                radius={[8, 8, 0, 0]}
                name="New users"
                isAnimationActive={!loading}
                animationDuration={1200}
              />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
