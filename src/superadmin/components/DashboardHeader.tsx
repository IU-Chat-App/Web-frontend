import { Link } from 'react-router-dom';
import {
  RefreshCw,
  Users,
  Ticket,
  ShieldCheck,
  Settings,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { formatDate, initials } from '../utils/format';

interface Props {
  onRefresh?: () => void;
  refreshing?: boolean;
  lastUpdated?: Date | null;
}

const quickLinks = [
  { to: '/admin/users', label: 'Manage Users', icon: Users },
  { to: '/admin/reports', label: 'Support Tickets', icon: Ticket },
  { to: '/admin/admins', label: 'Admin Team', icon: ShieldCheck },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function DashboardHeader({ onRefresh, refreshing, lastUpdated }: Props) {
  const { admin } = useAuth();

  return (
    <section className="relative rounded-card overflow-hidden shadow-card animate-fade-in-up">
      {/* Gradient background with decorative elements */}
      <div className="absolute inset-0 bg-gradient-to-br from-brand-start/10 via-brand-mid/5 to-accent-pink/10 dark:from-brand-start/20 dark:via-slate-900 dark:to-slate-900" />

      {/* Abstract wave */}
      <svg
        className="absolute bottom-0 left-0 w-full h-24 opacity-30 dark:opacity-20"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        aria-hidden
      >
        <path
          fill="url(#wave-gradient)"
          d="M0,64 C360,120 720,0 1080,48 C1260,72 1380,96 1440,80 L1440,120 L0,120 Z"
        />
        <defs>
          <linearGradient id="wave-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#5B4CFD" stopOpacity="0.4" />
            <stop offset="50%" stopColor="#7B61FF" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#A855F7" stopOpacity="0.4" />
          </linearGradient>
        </defs>
      </svg>

      {/* Floating circles */}
      <div className="absolute top-6 right-[28%] w-16 h-16 rounded-full bg-accent-cyan/20 blur-sm animate-float" aria-hidden />
      <div className="absolute top-12 right-[18%] w-8 h-8 rounded-full bg-accent-pink/30 animate-float-delayed" aria-hidden />
      <div className="absolute bottom-8 right-[35%] w-12 h-12 rounded-full bg-accent-purple/20 animate-float-slow" aria-hidden />

      <div className="relative p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        {/* Left: Welcome content */}
        <div className="flex items-start gap-5 min-w-0">
          <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-3xl bg-gradient-brand text-white flex items-center justify-center text-xl font-bold shadow-glow flex-shrink-0 ring-4 ring-white/50 dark:ring-slate-800/50">
            {initials(admin?.name)}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-widest text-brand-mid dark:text-brand-end">
              Welcome back
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-text-dark dark:text-white mt-1 truncate">
              {admin?.name ?? 'Admin'}
            </h2>
            <p className="text-sm text-text-light dark:text-slate-400 mt-1">
              {admin?.email ?? '—'}
            </p>
            {lastUpdated && (
              <p className="text-xs text-text-light dark:text-slate-500 mt-2 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Last updated {formatDate(lastUpdated.toISOString())} at{' '}
                {lastUpdated.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
              </p>
            )}
          </div>
        </div>

        {/* Right: Dashboard illustration */}
        <div className="hidden xl:flex items-center justify-center flex-shrink-0" aria-hidden>
          <div className="relative w-48 h-36">
            <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-brand-start/20 to-accent-pink/20 backdrop-blur-sm border border-white/30" />
            <div className="absolute top-4 left-4 right-4 h-3 rounded-full bg-white/40" />
            <div className="absolute top-10 left-4 w-16 h-16 rounded-2xl bg-gradient-brand opacity-80" />
            <div className="absolute top-10 left-24 right-4 h-4 rounded-lg bg-white/50" />
            <div className="absolute top-18 left-24 right-4 h-4 rounded-lg bg-white/30" />
            <div className="absolute bottom-4 left-4 right-4 flex gap-2">
              <div className="flex-1 h-8 rounded-xl bg-accent-blue/40" />
              <div className="flex-1 h-8 rounded-xl bg-accent-green/40" />
              <div className="flex-1 h-8 rounded-xl bg-accent-orange/40" />
            </div>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="relative px-6 sm:px-8 pb-6 flex flex-wrap items-center gap-2">
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="btn-pill ripple-effect disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} strokeWidth={2} />
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        )}
        {quickLinks.map((link) => {
          const Icon = link.icon;
          return (
            <Link key={link.to} to={link.to} className="btn-pill ripple-effect">
              <Icon className="w-4 h-4 text-brand-mid" strokeWidth={2} />
              <span className="hidden sm:inline">{link.label}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
