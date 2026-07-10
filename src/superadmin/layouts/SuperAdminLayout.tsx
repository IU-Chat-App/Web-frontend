import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';

/**
 * Shell for every authenticated /admin/* route.
 * Pairs a collapsible sidebar with a sticky top bar and a content area.
 */
export default function SuperAdminLayout() {
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-bg-light dark:bg-slate-950 flex transition-colors duration-300">
      <Sidebar
        open={open}
        collapsed={collapsed}
        onClose={() => setOpen(false)}
        onToggleCollapse={() => setCollapsed((s) => !s)}
      />
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar onToggleSidebar={() => setOpen((s) => !s)} />
        <main className="flex-1 p-4 sm:p-5 lg:p-7 overflow-x-hidden">
          <div className="animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
