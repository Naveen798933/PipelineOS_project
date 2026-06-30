import { Request, Response, NextFunction } from 'express';
import { MeetingService } from '../services/meetingService';

const meetingService = new MeetingService();

export const getMeetings = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await meetingService.getMeetings(req.user!, req.query);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getMeeting = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await meetingService.getMeeting(req.user!, req.params.id);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const createMeeting = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await meetingService.createMeeting(req.user!, req.body);
    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const updateMeeting = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await meetingService.updateMeeting(req.user!, req.params.id, req.body);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteMeeting = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await meetingService.deleteMeeting(req.user!, req.params.id);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};
