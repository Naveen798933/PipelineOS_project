import { Schema, model, Document, Types, models } from 'mongoose';

export interface IContact {
  name: string;
  email: string;
  phone: string;
  role: string;
}

export interface IAddress {
  street?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
}

export interface ICustomerActivity {
  action: string;
  timestamp: Date;
  actorId?: Types.ObjectId;
  actorName: string;
}

export interface ICustomer extends Document {
  company: string;
  contacts: IContact[];
  industry?: string;
  address: IAddress;
  assignedTo?: Types.ObjectId;
  activityTimeline: ICustomerActivity[];
  createdAt: Date;
  updatedAt: Date;
}

const ContactSchema = new Schema<IContact>({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  phone: { type: String, trim: true },
  role: { type: String, trim: true },
});

const AddressSchema = new Schema<IAddress>({
  street: { type: String, trim: true },
  city: { type: String, trim: true },
  state: { type: String, trim: true },
  zip: { type: String, trim: true },
  country: { type: String, trim: true },
});

const CustomerActivitySchema = new Schema<ICustomerActivity>({
  action: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  actorId: { type: Schema.Types.ObjectId, ref: 'User' },
  actorName: { type: String, required: true },
});

const CustomerSchema = new Schema<ICustomer>(
  {
    company: { type: String, required: true, unique: true, index: true, trim: true },
    contacts: [ContactSchema],
    industry: { type: String, trim: true },
    address: { type: AddressSchema, default: {} },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User' },
    activityTimeline: [CustomerActivitySchema],
  },
  { timestamps: true }
);

CustomerSchema.index({ company: 'text', 'contacts.name': 'text' });
CustomerSchema.index({ assignedTo: 1 });

export const Customer = (models.Customer as any) || model<ICustomer>('Customer', CustomerSchema);
