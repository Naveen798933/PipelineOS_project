import { z } from 'zod';

const ContactSchema = z.object({
  name: z.string().min(2, 'Contact name is required'),
  email: z.string().email('Invalid contact email'),
  phone: z.string().optional().default(''),
  role: z.string().optional().default(''),
});

const AddressSchema = z.object({
  street: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zip: z.string().optional(),
  country: z.string().optional(),
});

export const CreateCustomerSchema = z.object({
  company: z.string().min(2, 'Company name is required'),
  contacts: z.array(ContactSchema).min(1, 'At least one contact is required'),
  industry: z.string().optional(),
  address: AddressSchema.optional().default({}),
  assignedTo: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid assigned user ID').optional(),
});

export const UpdateCustomerSchema = CreateCustomerSchema.partial();
