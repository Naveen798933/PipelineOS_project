import { z } from 'zod';

export const CreateDealSchema = z.object({
  title: z.string().min(2, 'Deal title must be at least 2 characters'),
  customer: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid Customer ID'),
  stage: z.enum(['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost']).default('New'),
  value: z.number().min(0, 'Value cannot be negative'),
  probability: z.number().min(0, 'Probability must be at least 0').max(100, 'Probability cannot exceed 100'),
  expectedCloseDate: z.string().transform((str) => new Date(str)),
  assignedTo: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid assigned user ID').optional(),
});

export const UpdateDealSchema = CreateDealSchema.partial();
