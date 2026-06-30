import { z } from 'zod';

export const CreateMeetingSchema = z.object({
  title: z.string().min(2, 'Meeting title is required'),
  datetime: z.string().transform((str) => new Date(str)),
  participants: z.array(z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid participant ID')).min(1, 'At least one participant is required'),
  notes: z.string().optional(),
  status: z.enum(['Scheduled', 'Completed', 'Cancelled']).default('Scheduled'),
});

export const UpdateMeetingSchema = CreateMeetingSchema.partial();
