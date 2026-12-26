import { User, IUser } from '../models/User';
import { UpdateQuery } from 'mongoose';

export class UserRepository {
  async findById(id: string): Promise<IUser | null> {
    return User.findById(id);
  }

  async findByEmail(email: string): Promise<IUser | null> {
    return User.findOne({ email: email.toLowerCase().trim() });
  }

  async findByVerificationToken(token: string): Promise<IUser | null> {
    return User.findOne({ verificationToken: token });
  }

  async findByResetToken(token: string): Promise<IUser | null> {
    return User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: new Date() },
    });
  }

  async create(user: Partial<IUser>): Promise<IUser> {
    return User.create(user);
  }

  async rotateRefresh(id: string, previousHash: string, nextHash: string): Promise<IUser | null> {
    return User.findOneAndUpdate({ _id: id, refreshTokenHash: previousHash },
      { $set: { refreshTokenHash: nextHash } }, { new: true });
  }

  async update(id: string, updateData: UpdateQuery<IUser>): Promise<IUser | null> {
    return User.findByIdAndUpdate(id, updateData, { new: true });
  }
}
