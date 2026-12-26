import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, ITokenPayload } from '../utils/token';

import { User } from '../models/User';

declare global {
  namespace Express {
    interface Request {
      user?: ITokenPayload;
    }
  }
}

export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Access token missing or malformed',
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = verifyAccessToken(token);
    if (!/^[a-f0-9]{24}$/i.test(decoded.id)) throw Error('Invalid user');
    const current = await User.findById(decoded.id).select('role').lean();
    if (!current) throw Error('Unknown user');
    req.user = { ...decoded, role: current.role };
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Access token is invalid or expired',
    });
  }
};
