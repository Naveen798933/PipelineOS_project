import { Router } from 'express';
import { getAnalytics, exportData } from '../controllers/reportController';
import { authenticate } from '../middlewares/auth';
import { checkPermission } from '../middlewares/rbac';

const router = Router();

router.get('/analytics', authenticate, checkPermission('reports:read'), getAnalytics);
router.get('/export', authenticate, checkPermission('reports:read'), exportData);

export default router;
