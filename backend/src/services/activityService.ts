import { Types } from 'mongoose';
import { Activity } from '../models/Activity';

export const logActivity = async (
  actorId: string | Types.ObjectId,
  action: string,
  entityType: 'Lead' | 'Customer' | 'Deal' | 'Task' | 'Meeting' | 'User',
  entityId: string | Types.ObjectId,
  details?: string
): Promise<void> => {
  try {
    await Activity.create({
      actorId: new Types.ObjectId(actorId),
      action,
      entityType,
      entityId: new Types.ObjectId(entityId),
      details,
    });
  } catch (error) {
    // Fail silently in the request cycle, but log it internally
    console.error(`Failed to log activity for ${entityType} (${entityId}):`, error);
  }
};
