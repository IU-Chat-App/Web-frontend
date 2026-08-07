import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  LifeBuoy,
  Settings,
  Rocket,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import type { AdminRole } from '../types';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles?: AdminRole[];
}

const navItems: NavItem[] = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/admins', label: 'Admins', icon: ShieldCheck, roles: ['super_admin'] },
  { to: '/admin/reports', label: 'Support', icon: LifeBuoy },
  { to: '/admin/settings', label: 'Settings', icon: Settings, roles: ['super_admin'] },
];

interface Props {
  open: boolean;
  collapsed: boolean;
  onClose: () => void;
  onToggleCollapse: () => void;
}

export default function Sidebar({ open, collapsed, onClose, onToggleCollapse }: Props) {
  const { admin } = useAuth();
  const isCompact = collapsed && !open;
  const visibleNav = navItems.filter(
    (item) => !item.roles || (admin?.role && item.roles.includes(admin.role)),
  );

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen flex flex-col
          bg-gradient-sidebar text-white shadow-glow-lg
          transform transition-all duration-400 ease-in-out
          ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          ${isCompact ? 'w-[76px]' : 'w-64'}
        `}
      >
        {/* Logo */}
        <div className={`flex items-center gap-3 px-5 h-[72px] flex-shrink-0 ${isCompact ? 'justify-center px-3' : ''}`}>
          <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-white font-bold text-lg shadow-lg flex-shrink-0">
            IU
          </div>
          {!isCompact && (
            <div className="min-w-0 animate-fade-in">
              <div className="font-display font-bold text-white leading-tight text-lg">IU Chat</div>
              <div className="text-xs text-white/70 mt-0.5">Control Center</div>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className={`flex-1 px-3 py-2 space-y-1 overflow-y-auto ${isCompact ? 'px-2' : ''}`}>
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                title={isCompact ? item.label : undefined}
                className={({ isActive }) =>
                  `group flex items-center gap-3 px-3 py-3 rounded-2xl text-sm font-medium
                  transition-all duration-200 ease-out
                  ${isCompact ? 'justify-center px-2' : ''}
                  ${
                    isActive
                      ? 'bg-gradient-brand-active text-white shadow-lg shadow-pink-500/20 scale-[1.02]'
                      : 'text-white/80 hover:bg-white/15 hover:text-white hover:translate-x-0.5'
                  }`
                }
              >
                <Icon className="w-5 h-5 flex-shrink-0" strokeWidth={1.8} />
                {!isCompact && <span>{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* Promo card */}
        {!isCompact && (
          <div className="px-3 pb-3 flex-shrink-0">
            <div className="rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 p-4 animate-fade-in">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-400 to-purple-500 flex items-center justify-center mb-3 shadow-lg">
                <Rocket className="w-5 h-5 text-white" strokeWidth={1.8} />
              </div>
              <p className="text-sm font-semibold text-white">Need assistance?</p>
              <p className="text-xs text-white/70 mt-1 leading-relaxed">
                Explore docs or reach out to our engineering team.
              </p>
              <a
                href="mailto:support@iuindia.com"
                className="mt-3 inline-flex items-center justify-center w-full px-3 py-2 rounded-xl
                  bg-white text-brand-start text-xs font-bold
                  hover:bg-white/90 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200
                  shadow-md"
              >
                Get Help
              </a>
            </div>
          </div>
        )}

        {/* Collapse toggle — desktop only */}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:flex items-center justify-center h-10 mx-3 mb-4 rounded-xl
            bg-white/10 hover:bg-white/20 text-white/80 hover:text-white
            transition-all duration-200 flex-shrink-0"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </aside>
    </>
  );
}
