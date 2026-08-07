import { Link } from 'react-router-dom';
import { Users, Ticket, ShieldCheck, Settings, ArrowRight } from 'lucide-react';
import { formatNumber } from '../utils/format';
import { useAuth } from '../hooks/useAuth';
import type { DashboardOverview } from '../types';

interface Props {
  overview: DashboardOverview | null;
  loading?: boolean;
}

export default function QuickActionsPanel({ overview, loading }: Props) {
  const { admin } = useAuth();
  const isSuperAdmin = admin?.role === 'super_admin';
  const openTickets = overview?.totalReports ?? overview?.reportedUsers ?? 0;

  const actions = [
    {
      to: '/admin/users',
      title: 'View Users',
      subtitle: 'Search, block, or export accounts',
      icon: Users,
      gradient: 'from-emerald-500 to-teal-500',
      bg: 'bg-emerald-50/80 dark:bg-emerald-500/10',
      show: true,
    },
    {
      to: '/admin/reports',
      title: 'Support Tickets',
      subtitle: 'Respond to tickets and set priority',
      icon: Ticket,
      gradient: 'from-pink-500 to-rose-500',
      bg: 'bg-pink-50/80 dark:bg-pink-500/10',
      show: true,
    },
    {
      to: '/admin/admins',
      title: 'Manage Admins',
      subtitle: 'Invite, suspend, or update roles',
      icon: ShieldCheck,
      gradient: 'from-violet-500 to-purple-500',
      bg: 'bg-violet-50/80 dark:bg-violet-500/10',
      show: isSuperAdmin,
    },
    {
      to: '/admin/settings',
      title: 'Settings',
      subtitle: 'Maintenance mode, uploads, legal text',
      icon: Settings,
      gradient: 'from-amber-500 to-orange-500',
      bg: 'bg-amber-50/80 dark:bg-amber-500/10',
      show: isSuperAdmin,
    },
  ].filter((a) => a.show);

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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.title}
              to={action.to}
              className={`group relative rounded-card border border-border-light dark:border-slate-800
                ${action.bg} p-4 transition-all duration-200 hover:border-primary-blue/40 hover:-translate-y-0.5`}
            >
              <div
                className={`w-9 h-9 rounded-xl bg-gradient-to-br ${action.gradient} text-white flex items-center justify-center mb-3 shadow-sm`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <p className="font-semibold text-text-dark dark:text-white text-sm">{action.title}</p>
              <p className="text-xs text-text-light dark:text-slate-400 mt-1">{action.subtitle}</p>
              <ArrowRight className="w-4 h-4 absolute top-4 right-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
