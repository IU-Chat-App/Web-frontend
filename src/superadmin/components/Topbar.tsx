import { useNavigate } from 'react-router-dom';
import { Menu, LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { initials } from '../utils/format';
import DarkModeToggle from './DarkModeToggle';
import NotificationsPopover from './NotificationsPopover';

interface Props {
  onToggleSidebar: () => void;
}

export default function Topbar({ onToggleSidebar }: Props) {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/admin/login', { replace: true });
  }

  return (
    <header className="sticky top-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-b border-border-light dark:border-slate-800 shadow-nav">
      <div className="h-[68px] px-4 lg:px-6 flex items-center justify-between gap-4">
        {/* Left section */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            className="p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-text-light dark:text-slate-300
              transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-mid"
            onClick={onToggleSidebar}
            aria-label="Toggle navigation"
          >
            <Menu className="w-5 h-5" strokeWidth={1.8} />
          </button>

          <div className="min-w-0">
            <h1 className="font-display font-bold text-text-dark dark:text-white text-lg truncate">
              Dashboard
            </h1>
            <p className="text-xs text-text-light dark:text-slate-400 hidden sm:block">
              Super Admin Portal
            </p>
          </div>

          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 ml-1">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Live</span>
          </div>
        </div>

        {/* Right section */}
        <div className="flex items-center gap-1 sm:gap-2">
          <NotificationsPopover />
          <DarkModeToggle />

          <div className="flex items-center gap-3 pl-3 ml-1 border-l border-border-light dark:border-slate-700">
            <div className="w-10 h-10 rounded-2xl bg-gradient-brand text-white flex items-center justify-center text-sm font-bold shadow-glow flex-shrink-0">
              {initials(admin?.name)}
            </div>
            <div className="text-left hidden sm:block">
              <p className="text-sm font-semibold text-text-dark dark:text-white leading-tight">
                {admin?.name ?? 'Admin'}
              </p>
              <p className="text-xs text-text-light dark:text-slate-400 leading-tight capitalize">
                {(admin?.role ?? 'super_admin').replace('_', ' ')}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="p-2.5 rounded-xl text-text-light dark:text-slate-400
                hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400
                transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
              aria-label="Logout"
              title="Logout"
            >
              <LogOut className="w-4 h-4" strokeWidth={1.8} />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
