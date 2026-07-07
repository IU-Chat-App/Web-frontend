import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from '../components/ProtectedRoute';
import PermissionGate from '../components/PermissionGate';
import SuperAdminLayout from '../layouts/SuperAdminLayout';
import { NotificationProvider } from '../context/NotificationContext';
import Login from '../pages/Login';
import Dashboard from '../pages/Dashboard';
import Users from '../pages/Users';
import Admins from '../pages/Admins';
import Reports from '../pages/Reports';
import Profile from '../pages/Settings';
import AccessDenied from '../pages/AccessDenied';
import NotFound from '../pages/NotFound';
import { useAuth } from '../hooks/useAuth';

function DefaultAdminRedirect() {
  const { admin } = useAuth();
  const perms = admin?.permissions ?? [];

  if (!admin) return <Navigate to="dashboard" replace />;
  if (admin.role === 'super_admin') return <Navigate to="dashboard" replace />;

  const first =
    (perms.includes('dashboard') && '/admin/dashboard') ||
    (perms.includes('support_tickets') && '/admin/reports') ||
    (perms.includes('user_management') && '/admin/users') ||
    (perms.includes('admin_management') && '/admin/admins') ||
    (perms.includes('settings') && '/admin/settings') ||
    '/admin/403';

  return <Navigate to={first} replace />;
}

/**
 * Route map for the Super Admin Portal. Mounted by App.tsx at `/admin/*`.
 *
 *   Public:    /admin/login
 *   Index:     /admin                 → redirects to /admin/dashboard
 *   Protected (under SuperAdminLayout):
 *              /admin/dashboard
 *              /admin/users
 *              /admin/admins          (manage admin teammates — super-admin only)
 *              /admin/reports         (Support center: tickets / replies / status / priority)
 *              /admin/settings        (Profile + reset password)
 *
 * Removed features (analytics, groups, calls, broadcast) are redirected to the
 * dashboard so any stale bookmarks land somewhere meaningful instead of 404.
 */
export default function SuperAdminRoutes() {
  return (
    <Routes>
      <Route path="login" element={<Login />} />

      <Route
        element={
          <ProtectedRoute>
            <NotificationProvider>
              <SuperAdminLayout />
            </NotificationProvider>
          </ProtectedRoute>
        }
      >
        <Route index element={<DefaultAdminRedirect />} />
        <Route path="403" element={<AccessDenied />} />
        <Route
          path="dashboard"
          element={
            <PermissionGate permission="dashboard">
              <Dashboard />
            </PermissionGate>
          }
        />
        <Route
          path="users"
          element={
            <PermissionGate permission="user_management">
              <Users />
            </PermissionGate>
          }
        />
        <Route
          path="admins"
          element={
            <PermissionGate permission="admin_management">
              <Admins />
            </PermissionGate>
          }
        />
        <Route
          path="reports"
          element={
            <PermissionGate permission="support_tickets">
              <Reports />
            </PermissionGate>
          }
        />
        <Route
          path="settings"
          element={
            <PermissionGate permission="settings">
              <Profile />
            </PermissionGate>
          }
        />

        {/* Legacy / removed feature redirects — keep bookmarks alive. */}
        <Route path="analytics" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="groups" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="calls" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="broadcast" element={<Navigate to="/admin/dashboard" replace />} />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
