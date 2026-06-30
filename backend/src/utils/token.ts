import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export interface ITokenPayload {
  id: string;
  role: 'Admin' | 'Manager' | 'Sales Executive' | 'Viewer';
}

export const generateAccessToken = (user: { id: string; role: string }): string => {
  return jwt.sign(
    { id: user.id, role: user.role },
    env.JWT_ACCESS_SECRET,
    { expiresIn: '15m' }
  );
};

export const generateRefreshToken = (user: { id: string; role: string }): string => {
  return jwt.sign(
    { id: user.id, role: user.role },
    env.JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  );
};

export const verifyAccessToken = (token: string): ITokenPayload => {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as ITokenPayload;
};

export const verifyRefreshToken = (token: string): ITokenPayload => {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as ITokenPayload;
};
