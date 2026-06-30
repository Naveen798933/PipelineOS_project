import { Request, Response, NextFunction } from 'express';
import { DealService } from '../services/dealService';

const dealService = new DealService();

export const getDeals = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await dealService.getDeals(req.user!, req.query);
    res.status(200).json({
      success: true,
      data: result.deals, // just return array directly as dashboard/pipeline wants it, or wrap it
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

export const getDeal = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await dealService.getDeal(req.user!, req.params.id);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const createDeal = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await dealService.createDeal(req.user!, req.body);
    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const updateDeal = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await dealService.updateDeal(req.user!, req.params.id, req.body);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteDeal = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await dealService.deleteDeal(req.user!, req.params.id);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};
