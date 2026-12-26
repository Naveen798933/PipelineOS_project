import { Schema, model } from 'mongoose';
interface Invite { email: string; role: 'Manager' | 'Sales Executive' | 'Viewer'; tokenHash: string; expiresAt: Date; }
const schema = new Schema<Invite>({
  email: {type: String, required: true, unique: true, lowercase: true, trim: true},
  role: {type: String, required: true, enum: ['Manager','Sales Executive','Viewer']},
  tokenHash: {type: String, required: true},
  expiresAt: {type: Date, required: true, index: {expireAfterSeconds: 0}}
}, {timestamps: true});
export const WorkspaceInvite = model<Invite>('WorkspaceInvite', schema);
