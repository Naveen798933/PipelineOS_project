import { Router } from 'express';
import {
  getCustomers,
  getCustomer,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} from '../controllers/customerController';
import { authenticate } from '../middlewares/auth';
import { checkPermission } from '../middlewares/rbac';
import { validateBody } from '../middlewares/validate';
import { CreateCustomerSchema, UpdateCustomerSchema } from '../validators/customer';

const router = Router();

router.get('/', authenticate, checkPermission('customers:read'), getCustomers);
router.get('/:id', authenticate, checkPermission('customers:read'), getCustomer);
router.post(
  '/',
  authenticate,
  checkPermission('customers:write'),
  validateBody(CreateCustomerSchema),
  createCustomer
);
router.put(
  '/:id',
  authenticate,
  checkPermission('customers:write'),
  validateBody(UpdateCustomerSchema),
  updateCustomer
);
router.delete('/:id', authenticate, checkPermission('customers:write'), deleteCustomer);

export default router;
