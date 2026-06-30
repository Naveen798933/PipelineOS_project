import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

// Load env files
dotenv.config({ path: path.join(__dirname, '../../.env') });

const envSchema = z.object({
  PORT: z.coerce.number().default(5000),
  MONGODB_URI: z.string().default('mongodb://localhost:27017/pipelineos'),
  JWT_ACCESS_SECRET: z.string().default('super-secret-access-token-key-change-in-production'),
  JWT_REFRESH_SECRET: z.string().default('super-secret-refresh-token-key-change-in-production'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.format());
  process.exit(1);
}

export const env = parsed.data;
