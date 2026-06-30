import { Schema, model, Document, Types, models } from 'mongoose';

export interface IActivity extends Document {
  actorId: Types.ObjectId; // References User
  action: string; // e.g. "CREATE", "UPDATE", "DELETE", "STAGE_CHANGE", etc.
  entityType: 'Lead' | 'Customer' | 'Deal' | 'Task' | 'Meeting' | 'User';
  entityId: Types.ObjectId;
  details?: string; // Short narrative description
  timestamp: Date;
}

const ActivitySchema = new Schema<IActivity>(
  {
    actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    action: { type: String, required: true },
    entityType: {
      type: String,
      enum: ['Lead', 'Customer', 'Deal', 'Task', 'Meeting', 'User'],
      required: true,
    },
    entityId: { type: Schema.Types.ObjectId, required: true, index: true },
    details: { type: String },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false }
);

export const Activity = (models.Activity as any) || model<IActivity>('Activity', ActivitySchema);
