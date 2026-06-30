import { Router } from 'express';
import {
  getMeetings,
  getMeeting,
  createMeeting,
  updateMeeting,
  deleteMeeting,
} from '../controllers/meetingController';
import { authenticate } from '../middlewares/auth';
import { checkPermission } from '../middlewares/rbac';
import { validateBody } from '../middlewares/validate';
import { CreateMeetingSchema, UpdateMeetingSchema } from '../validators/meeting';

const router = Router();

router.get('/', authenticate, checkPermission('meetings:read'), getMeetings);
router.get('/:id', authenticate, checkPermission('meetings:read'), getMeeting);
router.post(
  '/',
  authenticate,
  checkPermission('meetings:write'),
  validateBody(CreateMeetingSchema),
  createMeeting
);
router.put(
  '/:id',
  authenticate,
  checkPermission('meetings:write'),
  validateBody(UpdateMeetingSchema),
  updateMeeting
);
router.delete('/:id', authenticate, checkPermission('meetings:write'), deleteMeeting);

export default router;
