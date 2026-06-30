import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

// Note: To avoid importing from backend directory in frontend build, let's redeclare permissions map locally
export const CLIENT_ROLE_PERMISSIONS: Record<string, string[]> = {
  Admin: [
    'leads:read', 'leads:write',
    'customers:read', 'customers:write',
    'deals:read', 'deals:write',
    'tasks:read', 'tasks:write',
    'meetings:read', 'meetings:write',
    'reports:read', 'reports:export',
    'users:manage'
  ],
  Manager: [
    'leads:read', 'leads:write',
    'customers:read', 'customers:write',
    'deals:read', 'deals:write',
    'tasks:read', 'tasks:write',
    'meetings:read', 'meetings:write',
    'reports:read'
  ],
  'Sales Executive': [
    'leads:read', 'leads:write',
    'customers:read', 'customers:write',
    'deals:read', 'deals:write',
    'tasks:read', 'tasks:write',
    'meetings:read', 'meetings:write',
    'reports:read'
  ],
  Viewer: [
    'leads:read',
    'customers:read',
    'deals:read',
    'tasks:read',
    'meetings:read',
    'reports:read'
  ]
};

export const PrivateRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="w-16 h-16 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

export const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return null;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

interface PermissionRouteProps {
  children: React.ReactNode;
  permission: string;
}

export const PermissionRoute: React.FC<PermissionRouteProps> = ({ children, permission }) => {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const permissions = CLIENT_ROLE_PERMISSIONS[user.role] || [];
  if (!permissions.includes(permission)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};
