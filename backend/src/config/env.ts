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

if (parsed.data.NODE_ENV === 'production') {
  // Do not silently use development credentials when a hosting config is missing.
  const required = ['MONGODB_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'FRONTEND_URL'] as const;
  const missing = required.filter((key) => !process.env[key]?.trim());
  const weakSecrets =
    parsed.data.JWT_ACCESS_SECRET.length < 32 ||
    parsed.data.JWT_REFRESH_SECRET.length < 32 ||
    parsed.data.JWT_ACCESS_SECRET === parsed.data.JWT_REFRESH_SECRET ||
    parsed.data.JWT_ACCESS_SECRET === 'super-secret-access-token-key-change-in-production' ||
    parsed.data.JWT_REFRESH_SECRET === 'super-secret-refresh-token-key-change-in-production';
  if (missing.length || weakSecrets) {
    console.error('Production configuration missing or unsafe. Required keys:', required.join(', '));
    process.exit(1);
  }
}

export const env = parsed.data;
