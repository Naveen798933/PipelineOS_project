import { Request, Response, NextFunction } from 'express';
import { ReportService } from '../services/reportService';

const reportService = new ReportService();

export const getAnalytics = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await reportService.getSalesAnalytics(req.user!);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const exportData = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const type = req.query.type as 'leads' | 'customers' | 'deals';
    if (!['leads', 'customers', 'deals'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Invalid export type. Must be leads, customers or deals.' });
    }

    const rawData = await reportService.getExportData(req.user!, type);
    const csvContent = reportService.convertToCSV(rawData);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=pipelineos_${type}_export.csv`);
    res.status(200).send(csvContent);
  } catch (error) {
    next(error);
  }
};
