import { z } from 'zod';

export const CreateTaskSchema = z.object({
  title: z.string().min(2, 'Task title is required'),
  dueDate: z.string().transform((str) => new Date(str)),
  priority: z.enum(['Low', 'Medium', 'High']).default('Medium'),
  status: z.enum(['Pending', 'Completed']).default('Pending'),
  assignedTo: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid assigned user ID'),
  recurrence: z.enum(['Daily', 'Weekly', 'Monthly', 'None']).default('None'),
});

export const UpdateTaskSchema = CreateTaskSchema.partial();
