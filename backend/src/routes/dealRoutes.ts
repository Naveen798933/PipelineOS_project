import { Router } from 'express';
import {
  getDeals,
  getDeal,
  createDeal,
  updateDeal,
  deleteDeal,
} from '../controllers/dealController';
import { authenticate } from '../middlewares/auth';
import { checkPermission } from '../middlewares/rbac';
import { validateBody } from '../middlewares/validate';
import { CreateDealSchema, UpdateDealSchema } from '../validators/deal';

const router = Router();

router.get('/', authenticate, checkPermission('deals:read'), getDeals);
router.get('/:id', authenticate, checkPermission('deals:read'), getDeal);
router.post(
  '/',
  authenticate,
  checkPermission('deals:write'),
  validateBody(CreateDealSchema),
  createDeal
);
router.put(
  '/:id',
  authenticate,
  checkPermission('deals:write'),
  validateBody(UpdateDealSchema),
  updateDeal
);
router.delete('/:id', authenticate, checkPermission('deals:write'), deleteDeal);

export default router;
