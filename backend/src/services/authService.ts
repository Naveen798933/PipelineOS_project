import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { UserRepository } from '../repositories/userRepository';
import { AppError } from '../middlewares/errorHandler';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/token';
import { logActivity } from './activityService';
import { env } from '../config/env';
import { User } from '../models/User';
import { WorkspaceInvite } from '../models/WorkspaceInvite';
import { sendPasswordReset } from './mailService';

const userRepository = new UserRepository();

const hashToken = (token: string): string => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

export class AuthService {
  async signup(name: string, email: string, password: string, inviteCode?: string) {
    const matches = (secret?: string) => Boolean(secret && inviteCode && crypto.timingSafeEqual(Buffer.from(hashToken(secret)), Buffer.from(hashToken(inviteCode))));
    const ownerEmail = env.ADMIN_SETUP_EMAIL?.toLowerCase();
    const ownerSetup = Boolean(ownerEmail === email.toLowerCase().trim() && matches(env.ADMIN_SETUP_TOKEN));
    if (env.NODE_ENV === 'production' && ownerEmail === email.toLowerCase().trim() && !ownerSetup) throw new AppError('Owner setup requires the correct invitation', 403);
    if (ownerSetup && await User.exists({ role: 'Admin' })) {
      throw new AppError('Owner setup has already been completed', 403);
    }
    const existingUser = await userRepository.findByEmail(email);
    if (existingUser) {
      throw new AppError('A user with this email already exists', 400);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    let invitedRole: 'Manager' | 'Sales Executive' | 'Viewer' = 'Sales Executive';
    if (!ownerSetup && !matches(env.WORKSPACE_INVITE_CODE)) {
      const invitation = inviteCode && await WorkspaceInvite.findOneAndDelete({
        email: email.toLowerCase().trim(), tokenHash: hashToken(inviteCode), expiresAt: { $gt: new Date() }
      });
      if (invitation) invitedRole = invitation.role;
      else if (env.NODE_ENV === 'production') throw new AppError('A valid workspace invitation is required', 403);
    }

    const newUser = await userRepository.create({
      name,
      email,
      passwordHash,
      role: ownerSetup ? 'Admin' : invitedRole,
      isVerified: false,
    });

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
        throw new AppError('Unauthorized', 401);
      }

      const newAccessToken = generateAccessToken({ id: user._id.toString(), role: user.role });
      const newRefreshToken = generateRefreshToken({ id: user._id.toString(), role: user.role });
      const hashedNewRefresh = hashToken(newRefreshToken);

      const rotated = await userRepository.rotateRefresh(user._id.toString(), hashedCurrent, hashedNewRefresh);
      if (!rotated) throw new AppError('Unauthorized', 401);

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
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) throw new AppError('Invalid verification token', 400);
    const user = await userRepository.findByVerificationToken(hashToken(token));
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
    if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
      throw new AppError('Password recovery is not configured. Contact your workspace administrator.', 503);
    }
    const message = 'If the account exists, a password reset link has been sent';
    const user = await userRepository.findByEmail(email);
    if (!user) return { message };
    const resetToken = crypto.randomBytes(32).toString('hex');
    await userRepository.update(user._id.toString(), {
      resetPasswordToken: hashToken(resetToken),
      resetPasswordExpires: new Date(Date.now() + 3600000),
    });
    try {
      await sendPasswordReset(user.email, resetToken);
    } catch {
      await User.updateOne({ _id: user._id, resetPasswordToken: hashToken(resetToken) },
        { $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 } });
      throw new AppError('Unable to send password recovery email. Try again later.', 503);
    }
    return { message };
  }

  async resetPassword(token: string, password: string) {
    if (!/^[a-f0-9]{64}$/.test(token)) throw new AppError('Invalid or expired reset token', 400);
    const tokenHash = hashToken(token);
    const user = await userRepository.findByResetToken(tokenHash);
    if (!user) {
      throw new AppError('Invalid or expired reset token', 400);
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const updated = await User.findOneAndUpdate(
      { _id: user._id, resetPasswordToken: tokenHash, resetPasswordExpires: { $gt: new Date() } },
      { $set: { passwordHash }, $unset: { resetPasswordToken: 1, resetPasswordExpires: 1, refreshTokenHash: 1, adminRefreshTokenHash: 1, adminRefreshExpires: 1 } },
      { new: true }
    );
    if (!updated) throw new AppError('Invalid or expired reset token', 400);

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
