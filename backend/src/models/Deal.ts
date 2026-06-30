import { Schema, model, Document, Types, models } from 'mongoose';

export type DealStage = 'New' | 'Qualified' | 'Proposal' | 'Negotiation' | 'Won' | 'Lost';

export interface IDeal extends Document {
  title: string;
  customer: Types.ObjectId; // References Customer
  stage: DealStage;
  value: number;
  probability: number; // 0 to 100
  expectedCloseDate: Date;
  assignedTo?: Types.ObjectId; // References User
  createdAt: Date;
  updatedAt: Date;
}

const DealSchema = new Schema<IDeal>(
  {
    title: { type: String, required: true, trim: true },
    customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    stage: {
      type: String,
      enum: ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'],
      default: 'New',
      index: true,
    },
    value: { type: Number, required: true, min: 0, default: 0 },
    probability: { type: Number, required: true, min: 0, max: 100, default: 10 },
    expectedCloseDate: { type: Date, required: true },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  },
  { timestamps: true }
);

DealSchema.index({ title: 'text' });

export const Deal = (models.Deal as any) || model<IDeal>('Deal', DealSchema);
