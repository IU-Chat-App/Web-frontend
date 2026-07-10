import { Link } from 'react-router-dom';
import { UserPlus, Users, Ticket, BarChart3, Settings, ArrowRight } from 'lucide-react';
import { formatNumber } from '../utils/format';
import type { DashboardOverview } from '../types';

interface Props {
  overview: DashboardOverview | null;
  loading?: boolean;
}

const actions = [
  {
    to: '/admin/users',
    title: 'Add User',
    subtitle: 'Create or invite new accounts',
    icon: UserPlus,
    gradient: 'from-blue-500 to-cyan-500',
    bg: 'bg-blue-50/80 dark:bg-blue-500/10',
  },
  {
    to: '/admin/users',
    title: 'View Users',
    subtitle: 'Search, block, or export accounts',
    icon: Users,
    gradient: 'from-emerald-500 to-teal-500',
    bg: 'bg-emerald-50/80 dark:bg-emerald-500/10',
  },
  {
    to: '/admin/reports',
    title: 'Support Tickets',
    subtitle: 'Respond to tickets and set priority',
    icon: Ticket,
    gradient: 'from-pink-500 to-rose-500',
    bg: 'bg-pink-50/80 dark:bg-pink-500/10',
  },
  {
    to: '/admin/reports',
    title: 'Reports',
    subtitle: 'Analytics and export data',
    icon: BarChart3,
    gradient: 'from-purple-500 to-violet-500',
    bg: 'bg-purple-50/80 dark:bg-purple-500/10',
  },
  {
    to: '/admin/settings',
    title: 'Settings',
    subtitle: 'Maintenance mode, uploads, legal text',
    icon: Settings,
    gradient: 'from-amber-500 to-orange-500',
    bg: 'bg-amber-50/80 dark:bg-amber-500/10',
  },
];

export default function QuickActionsPanel({ overview, loading }: Props) {
  const openTickets = overview?.totalReports ?? overview?.reportedUsers ?? 0;

  return (
    <section className="rounded-card bg-white dark:bg-slate-900 border border-border-light dark:border-slate-800 shadow-card p-6 animate-fade-in-up stagger-2">
      <div className="flex items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="font-display font-bold text-lg text-text-dark dark:text-white">Quick Actions</h3>
          <p className="text-sm text-text-light dark:text-slate-400 mt-0.5">
            Jump to the most common admin workflows
          </p>
        </div>
        {!loading && openTickets > 0 && (
          <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-pink-50 text-pink-600 dark:bg-pink-500/10 dark:text-pink-300 border border-pink-200 dark:border-pink-500/30">
            {formatNumber(openTickets)} open
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.title}
              to={action.to}
              className={`group relative rounded-card border border-border-light dark:border-slate-800
                ${action.bg} p-4
                hover:shadow-card-hover hover:-translate-y-1 hover:border-brand-mid/20
                transition-all duration-300`}
            >
              <div
                className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${action.gradient}
                  flex items-center justify-center shadow-md mb-3
                  group-hover:scale-110 transition-transform duration-300`}
              >
                <Icon className="w-5 h-5 text-white" strokeWidth={1.8} />
              </div>
              <p className="text-sm font-bold text-text-dark dark:text-white group-hover:text-brand-mid dark:group-hover:text-brand-end transition-colors">
                {action.title}
              </p>
              <p className="text-xs text-text-light dark:text-slate-400 mt-1 leading-relaxed">
                {action.subtitle}
              </p>
              <ArrowRight
                className="absolute top-4 right-4 w-4 h-4 text-text-light/40 group-hover:text-brand-mid
                  group-hover:translate-x-0.5 transition-all duration-200"
                strokeWidth={2}
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
