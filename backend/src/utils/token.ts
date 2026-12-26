import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import { env } from '../config/env';

export interface ITokenPayload {
  id: string;
  portal?: 'admin';
  role: 'Admin' | 'Manager' | 'Sales Executive' | 'Viewer';
}

export const generateAccessToken = (user: { id: string; role: string; portal?: 'admin' }): string => {
  return jwt.sign(
    { id: user.id, role: user.role, ...(user.portal ? { portal: user.portal } : {}) },
    env.JWT_ACCESS_SECRET,
    { expiresIn: '15m', algorithm: 'HS256' }
  );
};

export const generateRefreshToken = (user: { id: string; role: string }): string => {
  return jwt.sign(
    { id: user.id, role: user.role },
    env.JWT_REFRESH_SECRET,
    { expiresIn: '7d', jwtid: randomUUID(), algorithm: 'HS256' }
  );
};

export const verifyAccessToken = (token: string): ITokenPayload => {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] }) as ITokenPayload;
};

export const verifyRefreshToken = (token: string): ITokenPayload => {
  return jwt.verify(token, env.JWT_REFRESH_SECRET, { algorithms: ['HS256'] }) as ITokenPayload;
};
