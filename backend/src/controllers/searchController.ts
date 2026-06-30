import { Request, Response, NextFunction } from 'express';
import { SearchService } from '../services/searchService';

const searchService = new SearchService();

export const search = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query.q as string;
    const result = await searchService.globalSearch(req.user!, query);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
