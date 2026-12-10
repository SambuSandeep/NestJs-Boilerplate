import type { ConfigType } from '@nestjs/config';
import { registerAs } from '@nestjs/config';

import { validateEnv } from './env.validation';

export const databaseConfig = registerAs('database', () => {
  const env = validateEnv(process.env);

  return {
    url: env.DATABASE_URL,
    pool: {
      max: env.DATABASE_POOL_MAX,
      idleTimeoutMillis: env.DATABASE_POOL_IDLE_TIMEOUT_MS,
      connectionTimeoutMillis: env.DATABASE_CONNECTION_TIMEOUT_MS,
    },
    statementTimeoutMillis: env.DATABASE_STATEMENT_TIMEOUT_MS,
    ssl: env.DATABASE_SSL ? { rejectUnauthorized: env.DATABASE_SSL_REJECT_UNAUTHORIZED } : false,
    logging: env.DATABASE_LOGGING,
  };
});

export type DatabaseConfig = ConfigType<typeof databaseConfig>;
