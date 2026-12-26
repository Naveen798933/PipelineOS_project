import { Schema, model, Document, models } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: 'Admin' | 'Manager' | 'Sales Executive' | 'Viewer';
  isVerified: boolean;
  verificationToken?: string;
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  refreshTokenHash?: string;
  adminRefreshTokenHash?: string;
  adminRefreshExpires?: Date;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, index: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['Admin', 'Manager', 'Sales Executive', 'Viewer'],
      default: 'Sales Executive',
    },
    isVerified: { type: Boolean, default: false },
    verificationToken: { type: String },
    resetPasswordToken: { type: String },
    resetPasswordExpires: { type: Date },
    refreshTokenHash: { type: String },
    adminRefreshTokenHash: { type: String },
    adminRefreshExpires: { type: Date },
    lastLogin: { type: Date },
  },
  { timestamps: true }
);

UserSchema.index({ name: 'text', email: 'text' });

export const User = (models.User as any) || model<IUser>('User', UserSchema);
