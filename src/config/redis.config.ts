import type { ConfigType } from '@nestjs/config';
import { registerAs } from '@nestjs/config';

import { validateEnv } from './env.validation';

export const redisConfig = registerAs('redis', () => {
  const env = validateEnv(process.env);

  return {
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    username: env.REDIS_USERNAME,
    password: env.REDIS_PASSWORD,
    db: env.REDIS_DB,
    tls: env.REDIS_TLS,
    keyPrefix: env.REDIS_KEY_PREFIX,
  };
});

export type RedisConfig = ConfigType<typeof redisConfig>;
