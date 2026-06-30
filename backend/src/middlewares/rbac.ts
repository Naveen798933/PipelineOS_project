import { Response, NextFunction } from 'express';
import { Request } from 'express';

export type Permission =
  | 'leads:read'
  | 'leads:write'
  | 'customers:read'
  | 'customers:write'
  | 'deals:read'
  | 'deals:write'
  | 'tasks:read'
  | 'tasks:write'
  | 'meetings:read'
  | 'meetings:write'
  | 'reports:read'
  | 'reports:export'
  | 'users:manage';

export const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  Admin: [
    'leads:read',
    'leads:write',
    'customers:read',
    'customers:write',
    'deals:read',
    'deals:write',
    'tasks:read',
    'tasks:write',
    'meetings:read',
    'meetings:write',
    'reports:read',
    'reports:export',
    'users:manage',
  ],
  Manager: [
    'leads:read',
    'leads:write',
    'customers:read',
    'customers:write',
    'deals:read',
    'deals:write',
    'tasks:read',
    'tasks:write',
    'meetings:read',
    'meetings:write',
    'reports:read',
  ],
  'Sales Executive': [
    'leads:read',
    'leads:write',
    'customers:read',
    'customers:write',
    'deals:read',
    'deals:write',
    'tasks:read',
    'tasks:write',
    'meetings:read',
    'meetings:write',
    'reports:read',
  ],
  Viewer: [
    'leads:read',
    'customers:read',
    'deals:read',
    'tasks:read',
    'meetings:read',
    'reports:read',
  ],
};

export const checkPermission = (requiredPermission: Permission) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Unauthenticated. Access token is required.',
      });
    }

    const { role } = req.user;
    const permissions = ROLE_PERMISSIONS[role] || [];

    if (!permissions.includes(requiredPermission)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden. You do not have the required permission: ${requiredPermission}`,
      });
    }

    next();
  };
};
