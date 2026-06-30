import { Request, Response, NextFunction } from 'express';
import { getUserNotifications, markAsRead } from '../services/notificationService';

export const getNotifications = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await getUserNotifications(req.user!.id);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const markNotificationRead = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await markAsRead(req.user!.id, req.params.id);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
