import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: new URL('../../../.env', import.meta.url).pathname });
dotenv.config(); // Also load local .env if present

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z
    .string()
    .min(1)
    .default('postgresql://postgres:postgres@localhost:5432/splitbite'),
  JWT_SECRET: z
    .string()
    .min(16, 'JWT_SECRET must be at least 16 characters')
    .default('splitbite-dev-secret-change-in-production-32chars'),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  SWIGGY_MODE: z.enum(['demo', 'live', 'auto']).default('demo'),
  SWIGGY_MCP_URL: z.string().optional().default(''),
  SWIGGY_MCP_TOKEN: z.string().optional().default(''),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
