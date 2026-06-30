import { Schema, model, Document, Types, models } from 'mongoose';

export interface INote {
  body: string;
  createdBy: Types.ObjectId;
  createdAt: Date;
}

export interface IAttachment {
  filename: string;
  path: string;
  uploadedBy: Types.ObjectId;
  createdAt: Date;
}

export interface ILead extends Document {
  name: string;
  company: string;
  source: string;
  status: 'New' | 'Contacted' | 'Qualified' | 'Lost';
  priority: 'Low' | 'Medium' | 'High';
  assignedTo?: Types.ObjectId;
  tags: string[];
  notes: INote[];
  attachments: IAttachment[];
  createdAt: Date;
  updatedAt: Date;
}

const NoteSchema = new Schema<INote>(
  {
    body: { type: String, required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const AttachmentSchema = new Schema<IAttachment>(
  {
    filename: { type: String, required: true },
    path: { type: String, required: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const LeadSchema = new Schema<ILead>(
  {
    name: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    source: { type: String, default: 'Direct' },
    status: {
      type: String,
      enum: ['New', 'Contacted', 'Qualified', 'Lost'],
      default: 'New',
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
      default: 'Medium',
    },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User' },
    tags: [{ type: String, trim: true }],
    notes: [NoteSchema],
    attachments: [AttachmentSchema],
  },
  { timestamps: true }
);

// Create indexes for search, filtering and sorting
LeadSchema.index({ name: 'text', company: 'text' });
LeadSchema.index({ status: 1 });
LeadSchema.index({ priority: 1 });
LeadSchema.index({ assignedTo: 1 });

export const Lead = (models.Lead as any) || model<ILead>('Lead', LeadSchema);
