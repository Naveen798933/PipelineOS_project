import { Types } from 'mongoose';
import { Notification } from '../models/Notification';
import { AppError } from '../middlewares/errorHandler';

export const createNotification = async (
  userId: string | Types.ObjectId,
  type: 'TASK_DUE' | 'MEETING_REMINDER' | 'LEAD_ASSIGNED' | 'SYSTEM' | 'DEAL_WON',
  message: string
) => {
  try {
    return await Notification.create({
      userId: new Types.ObjectId(userId),
      type,
      message,
    });
  } catch (error) {
    console.error(`Failed to create notification for user ${userId}:`, error);
    return null;
  }
};

export const getUserNotifications = async (userId: string) => {
  return Notification.find({ userId: new Types.ObjectId(userId) })
    .sort({ createdAt: -1 })
    .limit(50);
};

export const markAsRead = async (userId: string, notificationId: string) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: new Types.ObjectId(notificationId), userId: new Types.ObjectId(userId) },
    { read: true },
    { new: true }
  );
  if (!notification) {
    throw new AppError('Notification not found', 404);
  }
  return notification;
};
