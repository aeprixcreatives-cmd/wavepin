import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const isTestEnv = process.env.NODE_ENV === 'test';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),
  API_PREFIX: z.string().default('/api/v1'),
  CORS_ORIGIN: z.string().default('http://localhost:3000,http://localhost:3001,http://localhost:8085'),
  DATABASE_URL: isTestEnv
    ? z.string().default('postgresql://pasahero_user:pasahero_password@localhost:5432/pasahero_db?schema=public')
    : z.string().min(1, 'DATABASE_URL is required'),
  REDIS_ENABLED: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v !== undefined ? v === 'true' : process.env.NODE_ENV === 'production')),
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().default(6379),
  REDIS_PASSWORD: z.string().optional().default(''),
  REDIS_DB: z.coerce.number().default(0),
  JWT_ACCESS_SECRET: isTestEnv
    ? z.string().min(16).default('test_wavepin_access_secret_key_32chars')
    : z.string().min(16, 'JWT_ACCESS_SECRET must be at least 16 chars'),
  JWT_REFRESH_SECRET: isTestEnv
    ? z.string().min(16).default('test_wavepin_refresh_secret_key_32chars')
    : z.string().min(16, 'JWT_REFRESH_SECRET must be at least 16 chars'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(900000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().default(100),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'http', 'debug']).default('debug'),
  LOG_FILE_PATH: z.string().optional().default('logs/app.log'),
  CV_API_KEY: z.string().default('wavepin_dev_cv_api_key_change_in_production'),
});

const parseEnv = () => {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    console.error('❌ Invalid environment variables:', JSON.stringify(parsed.error.format(), null, 2));
    process.exit(1);
  }

  if (
    parsed.data.NODE_ENV === 'production' &&
    (parsed.data.CV_API_KEY === 'wavepin_dev_cv_api_key_change_in_production' ||
      parsed.data.CV_API_KEY === 'pasahero_edge_cv_secret_api_key_2024')
  ) {
    console.error('❌ Production CV_API_KEY must not use a default placeholder secret.');
    process.exit(1);
  }

  return parsed.data;
};

export const env = parseEnv();
