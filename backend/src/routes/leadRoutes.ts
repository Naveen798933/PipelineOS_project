import { Router } from 'express';
import {
  getLeads,
  getLead,
  createLead,
  updateLead,
  deleteLead,
  addNote,
} from '../controllers/leadController';
import { authenticate } from '../middlewares/auth';
import { checkPermission } from '../middlewares/rbac';
import { validateBody } from '../middlewares/validate';
import { CreateLeadSchema, UpdateLeadSchema, AddNoteSchema } from '../validators/lead';

const router = Router();

router.get('/', authenticate, checkPermission('leads:read'), getLeads);
router.get('/:id', authenticate, checkPermission('leads:read'), getLead);
router.post('/', authenticate, checkPermission('leads:write'), validateBody(CreateLeadSchema), createLead);
router.put('/:id', authenticate, checkPermission('leads:write'), validateBody(UpdateLeadSchema), updateLead);
router.delete('/:id', authenticate, checkPermission('leads:write'), deleteLead);
router.post('/:id/notes', authenticate, checkPermission('leads:write'), validateBody(AddNoteSchema), addNote);

export default router;
