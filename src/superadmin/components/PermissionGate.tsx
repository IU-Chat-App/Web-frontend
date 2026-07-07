import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import type { AdminPermission } from '../types';

interface Props {
  permission: AdminPermission;
  children: ReactNode;
}

export default function PermissionGate({ permission, children }: Props) {
  const { admin } = useAuth();
  const location = useLocation();

  if (!admin) return <>{children}</>;
  if (admin.role === 'super_admin') return <>{children}</>;

  const allowed = (admin.permissions ?? []).includes(permission);
  if (allowed) return <>{children}</>;

  return <Navigate to="/admin/403" replace state={{ from: location }} />;
}

