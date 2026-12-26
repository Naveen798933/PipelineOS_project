import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export class AppError extends Error {
  constructor(public message: string, public statusCode: number = 500) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) return next(err);
  const status = err instanceof AppError ? err.statusCode
    : err?.code === 11000 ? 409
    : ['ValidationError', 'CastError'].includes(err?.name) || err?.type === 'entity.parse.failed' ? 400
    : err?.type === 'entity.too.large' ? 413 : 500;
  const message = err instanceof AppError ? err.message
    : status === 409 ? 'A record with these details already exists'
    : status === 400 ? 'Invalid request data'
    : status === 413 ? 'Request is too large' : 'Internal server error';
  logger.error(`[${req.method}] Status: ${status} - ${err?.name || 'Error'}`);
  return res.status(status).json({ success: false, message });
};
