import { Schema, model, Document, Types, models } from 'mongoose';

export interface ITask extends Document {
  title: string;
  dueDate: Date;
  priority: 'Low' | 'Medium' | 'High';
  status: 'Pending' | 'Completed';
  assignedTo: Types.ObjectId; // References User
  recurrence: 'Daily' | 'Weekly' | 'Monthly' | 'None';
  createdAt: Date;
  updatedAt: Date;
}

const TaskSchema = new Schema<ITask>(
  {
    title: { type: String, required: true, trim: true },
    dueDate: { type: Date, required: true },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
      default: 'Medium',
    },
    status: {
      type: String,
      enum: ['Pending', 'Completed'],
      default: 'Pending',
      index: true,
    },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    recurrence: {
      type: String,
      enum: ['Daily', 'Weekly', 'Monthly', 'None'],
      default: 'None',
    },
  },
  { timestamps: true }
);

TaskSchema.index({ title: 'text' });

export const Task = (models.Task as any) || model<ITask>('Task', TaskSchema);
