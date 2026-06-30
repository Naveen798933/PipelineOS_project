import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { UserRepository } from '../repositories/userRepository';
import { AppError } from '../middlewares/errorHandler';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/token';
import { logActivity } from './activityService';
import { logger } from '../utils/logger';

const userRepository = new UserRepository();

const hashToken = (token: string): string => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

export class AuthService {
  async signup(name: string, email: string, password: string) {
    const existingUser = await userRepository.findByEmail(email);
    if (existingUser) {
      throw new AppError('A user with this email already exists', 400);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const verificationToken = crypto.randomBytes(32).toString('hex');

    const newUser = await userRepository.create({
      name,
      email,
      passwordHash,
      role: 'Sales Executive',
      isVerified: false,
      verificationToken,
    });

    logger.info(`[MOCK EMAIL] Verification link for ${email}: http://localhost:5000/api/auth/verify?token=${verificationToken}`);

    await logActivity(
      newUser._id.toString(),
      'CREATE',
      'User',
      newUser._id,
      `User signed up with email ${email}`
    );

    return {
      id: newUser._id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      isVerified: newUser.isVerified,
    };
  }

  async login(email: string, password: string) {
    const user = await userRepository.findByEmail(email);
    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new AppError('Invalid email or password', 401);
    }

    const accessToken = generateAccessToken({ id: user._id.toString(), role: user.role });
    const refreshToken = generateRefreshToken({ id: user._id.toString(), role: user.role });
    const hashedRefresh = hashToken(refreshToken);

    await userRepository.update(user._id.toString(), {
      refreshTokenHash: hashedRefresh,
      lastLogin: new Date(),
    });

    await logActivity(
      user._id.toString(),
      'LOGIN',
      'User',
      user._id,
      `User logged in successfully`
    );

    return {
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
      },
    };
  }

  async logout(userId: string) {
    await userRepository.update(userId, { $unset: { refreshTokenHash: 1 } });
    await logActivity(
      userId,
      'LOGOUT',
      'User',
      userId,
      `User logged out`
    );
  }

  async refresh(refreshToken: string) {
    try {
      const decoded = verifyRefreshToken(refreshToken);
      const user = await userRepository.findById(decoded.id);

      if (!user || !user.refreshTokenHash) {
        throw new AppError('Unauthorized', 401);
      }

      const hashedCurrent = hashToken(refreshToken);

      if (user.refreshTokenHash !== hashedCurrent) {
        await userRepository.update(user._id.toString(), { $unset: { refreshTokenHash: 1 } });
        logger.warn(`Security Warning: Refresh token reuse detected for user ID ${user._id}`);
        throw new AppError('Unauthorized - Reuse detected', 401);
      }

      const newAccessToken = generateAccessToken({ id: user._id.toString(), role: user.role });
      const newRefreshToken = generateRefreshToken({ id: user._id.toString(), role: user.role });
      const hashedNewRefresh = hashToken(newRefreshToken);

      await userRepository.update(user._id.toString(), {
        refreshTokenHash: hashedNewRefresh,
      });

      return {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Unauthorized', 401);
    }
  }

  async verifyEmail(token: string) {
    const user = await userRepository.findByVerificationToken(token);
    if (!user) {
      throw new AppError('Invalid or expired email verification token', 400);
    }

    await userRepository.update(user._id.toString(), {
      isVerified: true,
      $unset: { verificationToken: 1 },
    });

    await logActivity(
      user._id.toString(),
      'UPDATE',
      'User',
      user._id,
      `User email verified successfully`
    );

    return { message: 'Email verified successfully' };
  }

  async forgotPassword(email: string) {
    const user = await userRepository.findByEmail(email);
    if (!user) {
      return { message: 'If the email exists, a reset link has been logged' };
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetExpires = new Date(Date.now() + 3600000); // 1 hour

    await userRepository.update(user._id.toString(), {
      resetPasswordToken: resetToken,
      resetPasswordExpires: resetExpires,
    });

    logger.info(`[MOCK EMAIL] Password Reset URL: http://localhost:5173/reset-password?token=${resetToken}`);

    return { message: 'If the email exists, a reset link has been logged' };
  }

  async resetPassword(token: string, password: string) {
    const user = await userRepository.findByResetToken(token);
    if (!user) {
      throw new AppError('Invalid or expired reset token', 400);
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await userRepository.update(user._id.toString(), {
      passwordHash,
      $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 },
    });

    await logActivity(
      user._id.toString(),
      'UPDATE',
      'User',
      user._id,
      `User password reset successfully`
    );

    return { message: 'Password reset successfully' };
  }

  async getMe(userId: string) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404);
    }
    return {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
    };
  }
}
