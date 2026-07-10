import { ReactNode } from 'react';
import { Radio } from 'lucide-react';
import {
  UserPlus,
  Circle,
  Ban,
  MessageCircle,
  Phone,
  AlertTriangle,
  CheckCircle2,
  Users,
} from 'lucide-react';
import { timeAgo } from '../utils/format';
import type { ActivityItem, ActivityType } from '../types';

const iconClass = 'w-4 h-4';

const ACTIVITY_ICONS: Record<ActivityType, ReactNode> = {
  user_registered: <UserPlus className={iconClass} strokeWidth={2} />,
  user_online: <Circle className={iconClass} strokeWidth={2} fill="currentColor" />,
  user_blocked: <Ban className={iconClass} strokeWidth={2} />,
  message_sent: <MessageCircle className={iconClass} strokeWidth={2} />,
  call_started: <Phone className={iconClass} strokeWidth={2} />,
  report_filed: <AlertTriangle className={iconClass} strokeWidth={2} />,
  admin_action: <CheckCircle2 className={iconClass} strokeWidth={2} />,
  group_created: <Users className={iconClass} strokeWidth={2} />,
};

const TINT: Record<ActivityType, string> = {
  user_registered: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300',
  user_online: 'bg-cyan-100 text-cyan-600 dark:bg-cyan-500/20 dark:text-cyan-300',
  user_blocked: 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300',
  message_sent: 'bg-purple-100 text-purple-600 dark:bg-purple-500/20 dark:text-purple-300',
  call_started: 'bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300',
  report_filed: 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300',
  admin_action: 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-200',
  group_created: 'bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300',
};

interface Props {
  items: ActivityItem[];
  loading?: boolean;
  emptyMessage?: string;
}

export default function RecentActivity({ items, loading, emptyMessage = 'No recent activity.' }: Props) {
  return (
    <div className="rounded-card bg-white dark:bg-slate-900 border border-border-light dark:border-slate-800 shadow-card overflow-hidden animate-fade-in-up">
      <div className="px-6 py-4 border-b border-border-light dark:border-slate-800 flex items-center justify-between">
        <h3 className="font-display font-bold text-lg text-text-dark dark:text-white">Recent Activity</h3>
        <span className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/10">
          <Radio className="w-3 h-3 animate-pulse" strokeWidth={2.5} />
          Real-time
        </span>
      </div>

      <div className="max-h-[420px] overflow-y-auto divide-y divide-border-light dark:divide-slate-800">
        {loading && (
          <div className="px-6 py-12 text-center text-sm text-text-light dark:text-slate-400">
            <span className="inline-flex items-center gap-2">
              <span className="w-5 h-5 rounded-full border-2 border-brand-mid border-t-transparent animate-spin" />
              Loading activity…
            </span>
          </div>
        )}
        {!loading && items.length === 0 && (
          <div className="px-6 py-12 text-center text-sm text-text-light dark:text-slate-400">
            {emptyMessage}
          </div>
        )}
        {!loading &&
          items.map((item) => (
            <div
              key={item.id}
              className="px-6 py-3.5 flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  TINT[item.type] ?? TINT.admin_action
                }`}
              >
                {ACTIVITY_ICONS[item.type] ?? ACTIVITY_ICONS.admin_action}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-text-dark dark:text-slate-200">
                  {item.userName && <span className="font-semibold">{item.userName} </span>}
                  {item.message}
                </p>
                <p className="text-xs text-text-light dark:text-slate-500 mt-0.5">
                  {timeAgo(item.createdAt)}
                </p>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}
