import { Router } from 'express';
import {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
} from '../controllers/taskController';
import { authenticate } from '../middlewares/auth';
import { checkPermission } from '../middlewares/rbac';
import { validateBody } from '../middlewares/validate';
import { CreateTaskSchema, UpdateTaskSchema } from '../validators/task';

const router = Router();

router.get('/', authenticate, checkPermission('tasks:read'), getTasks);
router.get('/:id', authenticate, checkPermission('tasks:read'), getTask);
router.post(
  '/',
  authenticate,
  checkPermission('tasks:write'),
  validateBody(CreateTaskSchema),
  createTask
);
router.put(
  '/:id',
  authenticate,
  checkPermission('tasks:write'),
  validateBody(UpdateTaskSchema),
  updateTask
);
router.delete('/:id', authenticate, checkPermission('tasks:write'), deleteTask);

export default router;
