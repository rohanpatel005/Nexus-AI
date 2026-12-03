import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
  DATABASE_URL: z
    .string()
    .default('postgresql://nexus:nexus_dev_password@localhost:5432/nexus_ai'),
  JWT_ACCESS_SECRET: z.string().min(16).default('dev_access_secret_change_me_in_prod_32chars'),
  JWT_REFRESH_SECRET: z.string().min(16).default('dev_refresh_secret_change_me_in_prod_32chars'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  ENCRYPTION_KEY: z
    .string()
    .length(64)
    .default('0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'),
  GEMINI_API_KEY: z.string().optional().default(''),
  OPENROUTER_API_KEY: z.string().optional().default(''),
  DEFAULT_AI_PROVIDER: z.enum(['gemini', 'openrouter']).default('gemini'),
  DEFAULT_GEMINI_MODEL: z.string().default('gemini-3.8-flash'),
  DEFAULT_OPENROUTER_MODEL: z.string().default('openrouter/free'),
  MAX_UPLOAD_SIZE_MB: z.coerce.number().default(20),
  UPLOAD_DIR: z.string().default('./uploads'),
});

const parsed = envSchema.safeParse({
  ...process.env,
  DATABASE_URL:
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.PRISMA_DATABASE_URL,
});
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
