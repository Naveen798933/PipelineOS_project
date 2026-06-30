import { Request, Response, NextFunction } from 'express';
import { DashboardService } from '../services/dashboardService';

const dashboardService = new DashboardService();

export const getDashboardStats = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await dashboardService.getStats(req.user!);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
