import { Schema, model, Document, Types, models } from 'mongoose';

export interface INotification extends Document {
  userId: Types.ObjectId; // References User
  type: 'TASK_DUE' | 'MEETING_REMINDER' | 'LEAD_ASSIGNED' | 'SYSTEM' | 'DEAL_WON';
  message: string;
  read: boolean;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: ['TASK_DUE', 'MEETING_REMINDER', 'LEAD_ASSIGNED', 'SYSTEM', 'DEAL_WON'],
      required: true,
    },
    message: { type: String, required: true },
    read: { type: Boolean, default: false, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const Notification = (models.Notification as any) || model<INotification>('Notification', NotificationSchema);
