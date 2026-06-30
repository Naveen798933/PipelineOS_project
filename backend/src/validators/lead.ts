import { z } from 'zod';

export const CreateLeadSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  company: z.string().min(2, 'Company name must be at least 2 characters').max(100),
  source: z.string().optional(),
  status: z.enum(['New', 'Contacted', 'Qualified', 'Lost']).default('New'),
  priority: z.enum(['Low', 'Medium', 'High']).default('Medium'),
  assignedTo: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid assigned user ID').optional(),
  tags: z.array(z.string()).default([]),
});

export const UpdateLeadSchema = CreateLeadSchema.partial();

export const AddNoteSchema = z.object({
  body: z.string().min(1, 'Note content cannot be empty'),
});
