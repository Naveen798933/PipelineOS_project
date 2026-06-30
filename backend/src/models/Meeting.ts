import { Schema, model, Document, Types, models } from 'mongoose';

export interface IMeeting extends Document {
  title: string;
  datetime: Date;
  participants: Types.ObjectId[]; // References User array
  notes?: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled';
  createdAt: Date;
  updatedAt: Date;
}

const MeetingSchema = new Schema<IMeeting>(
  {
    title: { type: String, required: true, trim: true },
    datetime: { type: Date, required: true },
    participants: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    notes: { type: String, trim: true },
    status: {
      type: String,
      enum: ['Scheduled', 'Completed', 'Cancelled'],
      default: 'Scheduled',
      index: true,
    },
  },
  { timestamps: true }
);

MeetingSchema.index({ title: 'text' });

export const Meeting = (models.Meeting as any) || model<IMeeting>('Meeting', MeetingSchema);
